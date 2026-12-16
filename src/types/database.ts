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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      attendance_days: {
        Row: {
          created_at: string
          date: string
          first_in: string | null
          id: string
          last_out: string | null
          late_minutes: number
          regularization_id: string | null
          regularized: boolean
          status: string
          updated_at: string
          user_id: string
          worked_minutes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          first_in?: string | null
          id?: string
          last_out?: string | null
          late_minutes?: number
          regularization_id?: string | null
          regularized?: boolean
          status: string
          updated_at?: string
          user_id: string
          worked_minutes?: number
        }
        Update: {
          created_at?: string
          date?: string
          first_in?: string | null
          id?: string
          last_out?: string | null
          late_minutes?: number
          regularization_id?: string | null
          regularized?: boolean
          status?: string
          updated_at?: string
          user_id?: string
          worked_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "attendance_days_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_days_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_punches: {
        Row: {
          accuracy_m: number | null
          at: string
          created_at: string
          device_hash: string | null
          distance_m: number | null
          flags: string[]
          id: string
          inside_geofence: boolean
          ip: string | null
          kind: string
          lat: number | null
          lng: number | null
          network_match: boolean
          note: string | null
          office_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          at?: string
          created_at?: string
          device_hash?: string | null
          distance_m?: number | null
          flags?: string[]
          id?: string
          inside_geofence?: boolean
          ip?: string | null
          kind: string
          lat?: number | null
          lng?: number | null
          network_match?: boolean
          note?: string | null
          office_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status: string
          user_id: string
        }
        Update: {
          accuracy_m?: number | null
          at?: string
          created_at?: string
          device_hash?: string | null
          distance_m?: number | null
          flags?: string[]
          id?: string
          inside_geofence?: boolean
          ip?: string | null
          kind?: string
          lat?: number | null
          lng?: number | null
          network_match?: boolean
          note?: string | null
          office_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_punches_office_id_fkey"
            columns: ["office_id"]
            isOneToOne: false
            referencedRelation: "offices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          at: string
          created_at: string
          details: Json | null
          diff: Json | null
          id: string
          record_id: string | null
          row_id: string
          table_name: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          at?: string
          created_at?: string
          details?: Json | null
          diff?: Json | null
          id?: string
          record_id?: string | null
          row_id: string
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          at?: string
          created_at?: string
          details?: Json | null
          diff?: Json | null
          id?: string
          record_id?: string | null
          row_id?: string
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      candidate_documents: {
        Row: {
          archived_at: string | null
          created_at: string
          document_type_id: string
          file_name: string
          file_path: string
          id: string
          id_proof_kind: string | null
          mime_type: string
          notes: string | null
          original_size_bytes: number | null
          size_bytes: number
          status: string
          student_id: string
          title: string
          upload_link_id: string | null
          uploaded_by: string | null
          uploaded_via: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          document_type_id: string
          file_name: string
          file_path: string
          id?: string
          id_proof_kind?: string | null
          mime_type: string
          notes?: string | null
          original_size_bytes?: number | null
          size_bytes: number
          status?: string
          student_id: string
          title: string
          upload_link_id?: string | null
          uploaded_by?: string | null
          uploaded_via: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          document_type_id?: string
          file_name?: string
          file_path?: string
          id?: string
          id_proof_kind?: string | null
          mime_type?: string
          notes?: string | null
          original_size_bytes?: number | null
          size_bytes?: number
          status?: string
          student_id?: string
          title?: string
          upload_link_id?: string | null
          uploaded_by?: string | null
          uploaded_via?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidate_documents_document_type_id_fkey"
            columns: ["document_type_id"]
            isOneToOne: false
            referencedRelation: "document_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_documents_upload_link_id_fkey"
            columns: ["upload_link_id"]
            isOneToOne: false
            referencedRelation: "document_upload_links"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_transfers: {
        Row: {
          at: string
          enrollment_id: string | null
          from_user: string
          id: string
          reason: string
          student_id: string
          to_user: string
          transferred_by: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          enrollment_id?: string | null
          from_user: string
          id?: string
          reason: string
          student_id: string
          to_user: string
          transferred_by: string
        }
        Update: {
          at?: string
          enrollment_id?: string | null
          from_user?: string
          id?: string
          reason?: string
          student_id?: string
          to_user?: string
          transferred_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidate_transfers_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_ledger"
            referencedColumns: ["enrollment_id"]
          },
          {
            foreignKeyName: "candidate_transfers_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_from_user_fkey"
            columns: ["from_user"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_from_user_fkey"
            columns: ["from_user"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_to_user_fkey"
            columns: ["to_user"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_to_user_fkey"
            columns: ["to_user"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_transferred_by_fkey"
            columns: ["transferred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_transfers_transferred_by_fkey"
            columns: ["transferred_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      celebration_wishes: {
        Row: {
          celebrant_id: string
          created_at: string
          from_user: string
          id: string
          kind: string
          message: string
          year: number
        }
        ComputedFields: never
        Insert: {
          celebrant_id: string
          created_at?: string
          from_user: string
          id?: string
          kind: string
          message: string
          year: number
        }
        Update: {
          celebrant_id?: string
          created_at?: string
          from_user?: string
          id?: string
          kind?: string
          message?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "celebration_wishes_celebrant_id_fkey"
            columns: ["celebrant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "celebration_wishes_celebrant_id_fkey"
            columns: ["celebrant_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "celebration_wishes_from_user_fkey"
            columns: ["from_user"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "celebration_wishes_from_user_fkey"
            columns: ["from_user"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      company_settings: {
        Row: {
          address: string
          admins_can_void: boolean
          attendance_auto_close_time: string
          attendance_default_weekly_off: number[]
          attendance_min_hours_full_day: number
          attendance_min_hours_half_day: number
          attendance_timezone: string
          celebration_emails_enabled: boolean
          celebrations_enabled: boolean
          created_at: string
          default_vat_treatment: string
          email: string
          email_body_template: string
          email_doc_request_template: string | null
          email_subject_template: string
          footer_note: string | null
          id: string
          logo_path: string | null
          monthly_top_performer_notification: boolean
          name: string
          no_vat_reason: string
          payroll_lates_per_half_day: number
          phone: string
          receipt_prefix: string
          show_aed_to_staff: boolean
          singleton: boolean
          statement_prefix: string
          support_access_enabled: boolean
          terms: string | null
          trn: string
          updated_at: string
          updated_by: string | null
          vat_enabled: boolean
          vat_rate: number
          website: string
          whatsapp_doc_request_template: string | null
          whatsapp_receipt_template: string
          whatsapp_statement_template: string
        }
        ComputedFields: never
        Insert: {
          address: string
          admins_can_void?: boolean
          attendance_auto_close_time?: string
          attendance_default_weekly_off?: number[]
          attendance_min_hours_full_day?: number
          attendance_min_hours_half_day?: number
          attendance_timezone?: string
          celebration_emails_enabled?: boolean
          celebrations_enabled?: boolean
          created_at?: string
          default_vat_treatment?: string
          email: string
          email_body_template?: string
          email_doc_request_template?: string | null
          email_subject_template?: string
          footer_note?: string | null
          id?: string
          logo_path?: string | null
          monthly_top_performer_notification?: boolean
          name: string
          no_vat_reason?: string
          payroll_lates_per_half_day?: number
          phone: string
          receipt_prefix?: string
          show_aed_to_staff?: boolean
          singleton?: boolean
          statement_prefix?: string
          support_access_enabled?: boolean
          terms?: string | null
          trn: string
          updated_at?: string
          updated_by?: string | null
          vat_enabled?: boolean
          vat_rate?: number
          website: string
          whatsapp_doc_request_template?: string | null
          whatsapp_receipt_template?: string
          whatsapp_statement_template?: string
        }
        Update: {
          address?: string
          admins_can_void?: boolean
          attendance_auto_close_time?: string
          attendance_default_weekly_off?: number[]
          attendance_min_hours_full_day?: number
          attendance_min_hours_half_day?: number
          attendance_timezone?: string
          celebration_emails_enabled?: boolean
          celebrations_enabled?: boolean
          created_at?: string
          default_vat_treatment?: string
          email?: string
          email_body_template?: string
          email_doc_request_template?: string | null
          email_subject_template?: string
          footer_note?: string | null
          id?: string
          logo_path?: string | null
          monthly_top_performer_notification?: boolean
          name?: string
          no_vat_reason?: string
          payroll_lates_per_half_day?: number
          phone?: string
          receipt_prefix?: string
          show_aed_to_staff?: boolean
          singleton?: boolean
          statement_prefix?: string
          support_access_enabled?: boolean
          terms?: string | null
          trn?: string
          updated_at?: string
          updated_by?: string | null
          vat_enabled?: boolean
          vat_rate?: number
          website?: string
          whatsapp_doc_request_template?: string | null
          whatsapp_receipt_template?: string
          whatsapp_statement_template?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          created_at: string
          default_fee: number | null
          duration: string | null
          id: string
          is_active: boolean
          level: string
          name: string
          university_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_fee?: number | null
          duration?: string | null
          id?: string
          is_active?: boolean
          level: string
          name: string
          university_id: string
        }
        Update: {
          created_at?: string
          default_fee?: number | null
          duration?: string | null
          id?: string
          is_active?: boolean
          level?: string
          name?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_seed_runs: {
        Row: {
          cleaned_at: string | null
          created_at: string
          id: string
          manifest: NonNullable<Json>
          run_label: string
        }
        ComputedFields: never
        Insert: {
          cleaned_at?: string | null
          created_at?: string
          id?: string
          manifest?: NonNullable<Json>
          run_label: string
        }
        Update: {
          cleaned_at?: string | null
          created_at?: string
          id?: string
          manifest?: NonNullable<Json>
          run_label?: string
        }
        Relationships: []
      }
      document_access_log: {
        Row: {
          action: string
          actor: string
          at: string
          document_id: string | null
          id: string
          ip: string | null
          metadata: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          at?: string
          document_id?: string | null
          id?: string
          ip?: string | null
          metadata?: Json | null
        }
        Update: {
          action?: string
          actor?: string
          at?: string
          document_id?: string | null
          id?: string
          ip?: string | null
          metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "document_access_log_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "candidate_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_types: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          helper_text: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          helper_text?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          helper_text?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      document_upload_links: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          last_used_at: string | null
          requested_types: string[]
          revoked_at: string | null
          student_id: string
          token: string
          upload_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          last_used_at?: string | null
          requested_types: string[]
          revoked_at?: string | null
          student_id: string
          token: string
          upload_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          last_used_at?: string | null
          requested_types?: string[]
          revoked_at?: string | null
          student_id?: string
          token?: string
          upload_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_upload_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_upload_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      email_rate_limits: {
        Row: {
          email_type: string
          id: string
          recipient: string
          reference_id: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email_type: string
          id?: string
          recipient: string
          reference_id: string
          sent_at?: string
          user_id: string
        }
        Update: {
          email_type?: string
          id?: string
          recipient?: string
          reference_id?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_rate_limits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_rate_limits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          admission_staff_id: string
          course_id: string
          created_at: string
          created_by: string
          discount: number
          id: string
          intake: string | null
          no_vat_reason: string | null
          opening_paid: number
          opening_paid_note: string | null
          share_enabled: boolean
          share_token: string
          specialization_id: string | null
          status: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
          total_fee: number
          university_id: string
          updated_at: string
          vat_rate: number
          vat_treatment: string
          vat_type: string
        }
        ComputedFields: never
        Insert: {
          admission_staff_id: string
          course_id: string
          created_at?: string
          created_by: string
          discount?: number
          id?: string
          intake?: string | null
          no_vat_reason?: string | null
          opening_paid?: number
          opening_paid_note?: string | null
          share_enabled?: boolean
          share_token?: string
          specialization_id?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id: string
          total_fee: number
          university_id: string
          updated_at?: string
          vat_rate?: number
          vat_treatment?: string
          vat_type?: string
        }
        Update: {
          admission_staff_id?: string
          course_id?: string
          created_at?: string
          created_by?: string
          discount?: number
          id?: string
          intake?: string | null
          no_vat_reason?: string | null
          opening_paid?: number
          opening_paid_note?: string | null
          share_enabled?: boolean
          share_token?: string
          specialization_id?: string | null
          status?: Database["public"]["Enums"]["enrollment_status"]
          student_id?: string
          total_fee?: number
          university_id?: string
          updated_at?: string
          vat_rate?: number
          vat_treatment?: string
          vat_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_admission_staff_id_fkey"
            columns: ["admission_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_admission_staff_id_fkey"
            columns: ["admission_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_specialization_id_fkey"
            columns: ["specialization_id"]
            isOneToOne: false
            referencedRelation: "specializations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          half_day: boolean
          id: string
          name: string
          office_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          date: string
          half_day?: boolean
          id?: string
          name: string
          office_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          half_day?: boolean
          id?: string
          name?: string
          office_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "holidays_office_id_fkey"
            columns: ["office_id"]
            isOneToOne: false
            referencedRelation: "offices"
            referencedColumns: ["id"]
          },
        ]
      }
      job_titles: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      leave_requests: {
        Row: {
          action_reason: string | null
          approver_id: string | null
          created_at: string
          from_date: string
          half_day: boolean
          id: string
          reason: string
          status: string
          to_date: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_reason?: string | null
          approver_id?: string | null
          created_at?: string
          from_date: string
          half_day?: boolean
          id?: string
          reason: string
          status?: string
          to_date: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_reason?: string | null
          approver_id?: string | null
          created_at?: string
          from_date?: string
          half_day?: boolean
          id?: string
          reason?: string
          status?: string
          to_date?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      offices: {
        Row: {
          address: string
          allowed_public_ips: string[]
          created_at: string
          id: string
          is_active: boolean
          latitude: number
          longitude: number
          name: string
          radius_m: number
          require_network_match: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          allowed_public_ips?: string[]
          created_at?: string
          id?: string
          is_active?: boolean
          latitude: number
          longitude: number
          name: string
          radius_m?: number
          require_network_match?: boolean
          updated_at?: string
        }
        Update: {
          address?: string
          allowed_public_ips?: string[]
          created_at?: string
          id?: string
          is_active?: boolean
          latitude?: number
          longitude?: number
          name?: string
          radius_m?: number
          require_network_match?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          balance_after_snapshot: number
          comments: string | null
          created_at: string
          enrollment_id: string
          fee_snapshot: number
          id: string
          idempotency_key: string | null
          mode: Database["public"]["Enums"]["payment_mode"]
          paid_at: string
          paid_before_snapshot: number
          payee_name: string | null
          pdf_path: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          purpose_note: string | null
          receipt_no: string
          received_by: string
          recorded_at: string
          reference_no: string | null
          share_enabled: boolean
          share_token: string
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
          taxable_amount: number
          vat_amount: number
          vat_rate: number
          vat_treatment: string
          vat_type: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after_snapshot: number
          comments?: string | null
          created_at?: string
          enrollment_id: string
          fee_snapshot: number
          id?: string
          idempotency_key?: string | null
          mode: Database["public"]["Enums"]["payment_mode"]
          paid_at: string
          paid_before_snapshot: number
          payee_name?: string | null
          pdf_path?: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          purpose_note?: string | null
          receipt_no: string
          received_by: string
          recorded_at?: string
          reference_no?: string | null
          share_enabled?: boolean
          share_token?: string
          status?: Database["public"]["Enums"]["payment_status"]
          student_id: string
          taxable_amount?: number
          vat_amount?: number
          vat_rate?: number
          vat_treatment?: string
          vat_type?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          balance_after_snapshot?: number
          comments?: string | null
          created_at?: string
          enrollment_id?: string
          fee_snapshot?: number
          id?: string
          idempotency_key?: string | null
          mode?: Database["public"]["Enums"]["payment_mode"]
          paid_at?: string
          paid_before_snapshot?: number
          payee_name?: string | null
          pdf_path?: string | null
          purpose?: Database["public"]["Enums"]["payment_purpose"]
          purpose_note?: string | null
          receipt_no?: string
          received_by?: string
          recorded_at?: string
          reference_no?: string | null
          share_enabled?: boolean
          share_token?: string
          status?: Database["public"]["Enums"]["payment_status"]
          student_id?: string
          taxable_amount?: number
          vat_amount?: number
          vat_rate?: number
          vat_treatment?: string
          vat_type?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_ledger"
            referencedColumns: ["enrollment_id"]
          },
          {
            foreignKeyName: "payments_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_lines: {
        Row: {
          absent_days: number
          adjustments: NonNullable<Json>
          adjustments_total: number
          admissions_count: number
          attendance_deduction: number
          base_salary: number
          collections_net: number
          commission: number
          commission_breakdown: NonNullable<Json>
          computed_at: string
          computed_by: string | null
          created_at: string
          deduction_days: number
          half_days: number
          id: string
          is_excluded: boolean
          late_days: number
          late_deduction_days: number
          net_pay: number
          not_employed_days: number
          override_at: string | null
          override_by: string | null
          override_reason: string | null
          override_unresolved: boolean
          rules_snapshot: NonNullable<Json>
          run_id: string
          unpaid_leave_days: number
          unresolved_dates: string[]
          unresolved_days: number
          updated_at: string
          user_id: string
          working_days: number
        }
        ComputedFields: never
        Insert: {
          absent_days?: number
          adjustments?: NonNullable<Json>
          adjustments_total?: number
          admissions_count?: number
          attendance_deduction?: number
          base_salary?: number
          collections_net?: number
          commission?: number
          commission_breakdown?: NonNullable<Json>
          computed_at?: string
          computed_by?: string | null
          created_at?: string
          deduction_days?: number
          half_days?: number
          id?: string
          is_excluded?: boolean
          late_days?: number
          late_deduction_days?: number
          net_pay?: number
          not_employed_days?: number
          override_at?: string | null
          override_by?: string | null
          override_reason?: string | null
          override_unresolved?: boolean
          rules_snapshot?: NonNullable<Json>
          run_id: string
          unpaid_leave_days?: number
          unresolved_dates?: string[]
          unresolved_days?: number
          updated_at?: string
          user_id: string
          working_days?: number
        }
        Update: {
          absent_days?: number
          adjustments?: NonNullable<Json>
          adjustments_total?: number
          admissions_count?: number
          attendance_deduction?: number
          base_salary?: number
          collections_net?: number
          commission?: number
          commission_breakdown?: NonNullable<Json>
          computed_at?: string
          computed_by?: string | null
          created_at?: string
          deduction_days?: number
          half_days?: number
          id?: string
          is_excluded?: boolean
          late_days?: number
          late_deduction_days?: number
          net_pay?: number
          not_employed_days?: number
          override_at?: string | null
          override_by?: string | null
          override_reason?: string | null
          override_unresolved?: boolean
          rules_snapshot?: NonNullable<Json>
          run_id?: string
          unpaid_leave_days?: number
          unresolved_dates?: string[]
          unresolved_days?: number
          updated_at?: string
          user_id?: string
          working_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "payroll_lines_computed_by_fkey"
            columns: ["computed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_computed_by_fkey"
            columns: ["computed_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_override_by_fkey"
            columns: ["override_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_override_by_fkey"
            columns: ["override_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_lines_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          created_at: string
          created_by: string
          finalised_at: string | null
          finalised_by: string | null
          id: string
          period_month: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          finalised_at?: string | null
          finalised_by?: string | null
          id?: string
          period_month: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          finalised_at?: string | null
          finalised_by?: string | null
          id?: string
          period_month?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_finalised_by_fkey"
            columns: ["finalised_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_finalised_by_fkey"
            columns: ["finalised_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          admin_scope: string
          archived_at: string | null
          avatar_url: string | null
          celebrate_anniversary: boolean
          celebrate_birthday: boolean
          created_at: string
          display_name: string | null
          email_digest_enabled: boolean
          employee_id: string | null
          full_name: string
          gender: string | null
          id: string
          is_active: boolean
          is_sales_team: boolean
          is_support: boolean
          job_title: string | null
          joining_date: string | null
          phone: string | null
          reports_to: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          work_email: string | null
        }
        ComputedFields: never
        Insert: {
          admin_scope?: string
          archived_at?: string | null
          avatar_url?: string | null
          celebrate_anniversary?: boolean
          celebrate_birthday?: boolean
          created_at?: string
          display_name?: string | null
          email_digest_enabled?: boolean
          employee_id?: string | null
          full_name: string
          gender?: string | null
          id: string
          is_active?: boolean
          is_sales_team?: boolean
          is_support?: boolean
          job_title?: string | null
          joining_date?: string | null
          phone?: string | null
          reports_to?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          work_email?: string | null
        }
        Update: {
          admin_scope?: string
          archived_at?: string | null
          avatar_url?: string | null
          celebrate_anniversary?: boolean
          celebrate_birthday?: boolean
          created_at?: string
          display_name?: string | null
          email_digest_enabled?: boolean
          employee_id?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          is_active?: boolean
          is_sales_team?: boolean
          is_support?: boolean
          job_title?: string | null
          joining_date?: string | null
          phone?: string | null
          reports_to?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          work_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      public_rate_limits: {
        Row: {
          count: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          key: string
          window_start: string
        }
        Update: {
          count?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      receipt_counters: {
        Row: {
          last_no: number
          year: number
        }
        ComputedFields: never
        Insert: {
          last_no?: number
          year: number
        }
        Update: {
          last_no?: number
          year?: number
        }
        Relationships: []
      }
      regularization_requests: {
        Row: {
          action_reason: string | null
          approver_id: string | null
          created_at: string
          date: string
          id: string
          reason: string
          requested_in: string
          requested_out: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_reason?: string | null
          approver_id?: string | null
          created_at?: string
          date: string
          id?: string
          reason: string
          requested_in: string
          requested_out: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_reason?: string | null
          approver_id?: string | null
          created_at?: string
          date?: string
          id?: string
          reason?: string
          requested_in?: string
          requested_out?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "regularization_requests_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regularization_requests_approver_id_fkey"
            columns: ["approver_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regularization_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "regularization_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_feed_pings: {
        Row: {
          created_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
        }
        Update: {
          created_at?: string
          id?: never
        }
        Relationships: []
      }
      share_logs: {
        Row: {
          channel: Database["public"]["Enums"]["share_channel"]
          created_at: string
          enrollment_id: string | null
          id: string
          meta: NonNullable<Json>
          payment_id: string | null
          recipient: string | null
          sent_at: string
          sent_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel: Database["public"]["Enums"]["share_channel"]
          created_at?: string
          enrollment_id?: string | null
          id?: string
          meta?: NonNullable<Json>
          payment_id?: string | null
          recipient?: string | null
          sent_at?: string
          sent_by?: string | null
        }
        Update: {
          channel?: Database["public"]["Enums"]["share_channel"]
          created_at?: string
          enrollment_id?: string | null
          id?: string
          meta?: NonNullable<Json>
          payment_id?: string | null
          recipient?: string | null
          sent_at?: string
          sent_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "share_logs_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_ledger"
            referencedColumns: ["enrollment_id"]
          },
          {
            foreignKeyName: "share_logs_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "share_logs_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "share_logs_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "share_logs_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      specializations: {
        Row: {
          course_id: string
          created_at: string
          default_fee: number | null
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          default_fee?: number | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          course_id?: string
          created_at?: string
          default_fee?: number | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "specializations_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_attendance_settings: {
        Row: {
          allow_field_punch: boolean
          attendance_required: boolean
          created_at: string
          grace_minutes: number
          office_id: string | null
          require_network_match: boolean | null
          shift_end: string
          shift_start: string
          updated_at: string
          user_id: string
          weekly_off: number[]
        }
        ComputedFields: never
        Insert: {
          allow_field_punch?: boolean
          attendance_required?: boolean
          created_at?: string
          grace_minutes?: number
          office_id?: string | null
          require_network_match?: boolean | null
          shift_end?: string
          shift_start?: string
          updated_at?: string
          user_id: string
          weekly_off?: number[]
        }
        Update: {
          allow_field_punch?: boolean
          attendance_required?: boolean
          created_at?: string
          grace_minutes?: number
          office_id?: string | null
          require_network_match?: boolean | null
          shift_end?: string
          shift_start?: string
          updated_at?: string
          user_id?: string
          weekly_off?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "staff_attendance_settings_office_id_fkey"
            columns: ["office_id"]
            isOneToOne: false
            referencedRelation: "offices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_attendance_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_attendance_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_commission_rules: {
        Row: {
          amount_per_sale: number | null
          archive_reason: string | null
          archived_at: string | null
          archived_by: string | null
          basis: string
          created_at: string
          created_by: string
          effective_from: string
          effective_to: string | null
          id: string
          is_active: boolean
          mode: string
          name: string
          rate_percent: number | null
          target: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_per_sale?: number | null
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          basis: string
          created_at?: string
          created_by: string
          effective_from: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          mode: string
          name: string
          rate_percent?: number | null
          target?: number
          user_id: string
        }
        Update: {
          amount_per_sale?: number | null
          archive_reason?: string | null
          archived_at?: string | null
          archived_by?: string | null
          basis?: string
          created_at?: string
          created_by?: string
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          mode?: string
          name?: string
          rate_percent?: number | null
          target?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_commission_rules_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_commission_rules_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_commission_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_commission_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_commission_rules_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_commission_rules_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_salary_settings: {
        Row: {
          base_salary: number
          created_at: string
          created_by: string
          is_payroll_enabled: boolean
          last_working_day: string | null
          notes: string | null
          updated_at: string
          updated_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          base_salary?: number
          created_at?: string
          created_by: string
          is_payroll_enabled?: boolean
          last_working_day?: string | null
          notes?: string | null
          updated_at?: string
          updated_by: string
          user_id: string
        }
        Update: {
          base_salary?: number
          created_at?: string
          created_by?: string
          is_payroll_enabled?: boolean
          last_working_day?: string | null
          notes?: string | null
          updated_at?: string
          updated_by?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_salary_settings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_salary_settings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_salary_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_salary_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_salary_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_salary_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_sensitive_details: {
        Row: {
          address: string | null
          dob: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          personal_email: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          dob?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          personal_email?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          dob?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          personal_email?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_sensitive_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_sensitive_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      student_addresses: {
        Row: {
          city: string
          contact_name: string | null
          contact_phone: string | null
          country: string
          created_at: string
          created_by: string
          id: string
          is_default: boolean
          line1: string
          line2: string | null
          postal_code: string | null
          state: string | null
          student_id: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city: string
          contact_name?: string | null
          contact_phone?: string | null
          country?: string
          created_at?: string
          created_by: string
          id?: string
          is_default?: boolean
          line1: string
          line2?: string | null
          postal_code?: string | null
          state?: string | null
          student_id: string
          type: string
          updated_at?: string
        }
        Update: {
          city?: string
          contact_name?: string | null
          contact_phone?: string | null
          country?: string
          created_at?: string
          created_by?: string
          id?: string
          is_default?: boolean
          line1?: string
          line2?: string | null
          postal_code?: string | null
          state?: string | null
          student_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_addresses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_addresses_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_counters: {
        Row: {
          id: number
          last_no: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          last_no?: number
        }
        Update: {
          id?: number
          last_no?: number
        }
        Relationships: []
      }
      students: {
        Row: {
          created_at: string
          created_by: string
          email: string | null
          full_name: string
          guardian_email: string | null
          guardian_name: string | null
          guardian_phone: string | null
          guardian_relation: string | null
          guardian_whatsapp: string | null
          id: string
          is_active: boolean
          mobile: string
          notes: string | null
          owner_id: string | null
          student_code: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          email?: string | null
          full_name: string
          guardian_email?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          guardian_relation?: string | null
          guardian_whatsapp?: string | null
          id?: string
          is_active?: boolean
          mobile: string
          notes?: string | null
          owner_id?: string | null
          student_code: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          email?: string | null
          full_name?: string
          guardian_email?: string | null
          guardian_name?: string | null
          guardian_phone?: string | null
          guardian_relation?: string | null
          guardian_whatsapp?: string | null
          id?: string
          is_active?: boolean
          mobile?: string
          notes?: string | null
          owner_id?: string | null
          student_code?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      transfer_requests: {
        Row: {
          created_at: string
          enrollment_id: string | null
          id: string
          reason: string
          requested_by: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          student_id: string
          to_user: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enrollment_id?: string | null
          id?: string
          reason: string
          requested_by: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          student_id: string
          to_user: string
        }
        Update: {
          created_at?: string
          enrollment_id?: string | null
          id?: string
          reason?: string
          requested_by?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          student_id?: string
          to_user?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfer_requests_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollment_ledger"
            referencedColumns: ["enrollment_id"]
          },
          {
            foreignKeyName: "transfer_requests_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_to_user_fkey"
            columns: ["to_user"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transfer_requests_to_user_fkey"
            columns: ["to_user"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          country: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      enrollment_ledger: {
        Row: {
          balance: number | null
          discount: number | null
          enrollment_id: string | null
          last_payment_at: string | null
          net_fee: number | null
          no_vat_reason: string | null
          opening_paid: number | null
          opening_paid_note: string | null
          payment_count: number | null
          student_id: string | null
          taxable: number | null
          total_fee: number | null
          total_paid: number | null
          total_payable: number | null
          vat_amount: number | null
          vat_rate: number | null
          vat_total: number | null
          vat_treatment: string | null
          vat_type: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_directory_view: {
        Row: {
          address: string | null
          admin_scope: string | null
          avatar_url: string | null
          celebrate_anniversary: boolean | null
          celebrate_birthday: boolean | null
          created_at: string | null
          display_name: string | null
          dob: string | null
          email_digest_enabled: boolean | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          employee_id: string | null
          full_name: string | null
          id: string | null
          is_active: boolean | null
          job_title: string | null
          joining_date: string | null
          personal_email: string | null
          phone: string | null
          reports_to: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          updated_at: string | null
          work_email: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
      student_directory_view: {
        Row: {
          admission_staff_ids: string[] | null
          candidate_status: string | null
          course_ids: string[] | null
          course_names: string | null
          created_at: string | null
          created_by: string | null
          email: string | null
          enrollment_count: number | null
          full_name: string | null
          id: string | null
          is_active: boolean | null
          last_payment_at: string | null
          mobile: string | null
          notes: string | null
          owner_avatar_url: string | null
          owner_id: string | null
          owner_name: string | null
          student_code: string | null
          total_balance: number | null
          total_doc_types_count: number | null
          total_net_fee: number | null
          total_paid: number | null
          university_ids: string[] | null
          university_names: string | null
          updated_at: string | null
          verified_docs_count: number | null
          whatsapp: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "students_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "staff_directory_view"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_student_enrollment: {
        Args: {
          p_admission_staff_id?: string
          p_course_id: string
          p_discount?: number
          p_intake?: string
          p_no_vat_reason?: string
          p_opening_paid?: number
          p_opening_paid_note?: string
          p_specialization_id?: string
          p_student_id: string
          p_total_fee?: number
          p_university_id: string
          p_vat_rate?: number
          p_vat_treatment?: string
        }
        Returns: Json
      }
      approve_field_punch: {
        Args: { p_action: string; p_punch_id: string; p_reason?: string }
        Returns: Json
      }
      approve_leave_request: {
        Args: { p_action: string; p_reason?: string; p_request_id: string }
        Returns: Json
      }
      approve_regularization: {
        Args: { p_action: string; p_reason?: string; p_request_id: string }
        Returns: Json
      }
      archive_candidate_document: {
        Args: { p_document_id: string }
        Returns: {
          archived_at: string | null
          created_at: string
          document_type_id: string
          file_name: string
          file_path: string
          id: string
          id_proof_kind: string | null
          mime_type: string
          notes: string | null
          original_size_bytes: number | null
          size_bytes: number
          status: string
          student_id: string
          title: string
          upload_link_id: string | null
          uploaded_by: string | null
          uploaded_via: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "candidate_documents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      can_manage_user: { Args: { p_target: string }; Returns: boolean }
      check_and_log_email_rate_limit: {
        Args: {
          p_email_type: string
          p_recipient: string
          p_reference_id: string
        }
        Returns: Json
      }
      cleanup_demo_seed_run: { Args: { p_run_id: string }; Returns: Json }
      cleanup_test_attendance_user: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      create_document_upload_link:
        | {
            Args: {
              p_expiry_days?: number
              p_requested_types: string[]
              p_student_id: string
            }
            Returns: {
              created_at: string
              created_by: string
              expires_at: string
              id: string
              last_used_at: string | null
              requested_types: string[]
              revoked_at: string | null
              student_id: string
              token: string
              upload_count: number
            }
            SetofOptions: {
              from: "*"
              to: "document_upload_links"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              p_expiry_days?: number
              p_requested_types: string[]
              p_student_id: string
            }
            Returns: {
              created_at: string
              created_by: string
              expires_at: string
              id: string
              last_used_at: string | null
              requested_types: string[]
              revoked_at: string | null
              student_id: string
              token: string
              upload_count: number
            }
            SetofOptions: {
              from: "*"
              to: "document_upload_links"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      create_notification: {
        Args: {
          p_body: string
          p_entity_id?: string
          p_entity_type?: string
          p_link?: string
          p_title: string
          p_type: string
          p_user_id: string
        }
        Returns: string
      }
      create_student_with_enrollment: {
        Args: {
          p_admission_staff_id?: string
          p_billing_address?: Json
          p_course_id?: string
          p_discount?: number
          p_email?: string
          p_full_name: string
          p_guardian_email?: string
          p_guardian_name?: string
          p_guardian_phone?: string
          p_guardian_relation?: string
          p_guardian_whatsapp?: string
          p_intake?: string
          p_mobile: string
          p_no_vat_reason?: string
          p_notes?: string
          p_opening_paid?: number
          p_opening_paid_note?: string
          p_shipping_address?: Json
          p_specialization_id?: string
          p_total_fee?: number
          p_university_id?: string
          p_vat_rate?: number
          p_vat_treatment?: string
          p_vat_type?: string
          p_whatsapp?: string
        }
        Returns: Json
      }
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_role: { Args: Record<PropertyKey, never>; Returns: string }
      dashboard_kpis:
        | { Args: Record<PropertyKey, never>; Returns: Json }
        | {
            Args: { p_from: string; p_staff_id?: string; p_to: string }
            Returns: Json
          }
      delete_test_candidate: {
        Args: { p_student_id: string }
        Returns: undefined
      }
      finalise_payroll_run: { Args: { p_run_id: string }; Returns: undefined }
      generate_payroll_run: { Args: { p_month: string }; Returns: string }
      get_admin_recipients_for: {
        Args: { p_staff_id?: string }
        Returns: {
          admin_id: string
        }[]
      }
      get_candidate_directory_kpis: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance_due_count: number
          collected_this_month: number
          fully_paid_count: number
          no_enrollment_count: number
          outstanding_balance: number
          overdue_count: number
          total_candidates: number
        }[]
      }
      get_candidate_documents_summary: {
        Args: { p_student_id: string }
        Returns: Json
      }
      get_celebration_wishes_feed: {
        Args: { p_celebrant_id: string; p_kind: string; p_year?: number }
        Returns: {
          can_delete: boolean
          created_at: string
          from_user_avatar: string
          from_user_id: string
          from_user_name: string
          id: string
          message: string
        }[]
      }
      get_celebrations_today: {
        Args: { p_date?: string }
        Returns: {
          avatar_url: string
          first_name: string
          full_name: string
          is_self: boolean
          joined_month_year: string
          kind: string
          user_id: string
          years: number
        }[]
      }
      get_link_documents_stats: { Args: { p_days?: number }; Returns: Json }
      get_public_receipt: { Args: { p_token: string }; Returns: Json }
      get_public_statement: { Args: { p_token: string }; Returns: Json }
      get_sales_feed: {
        Args: { p_limit?: number }
        Returns: {
          amount: number
          course_name: string
          happened_at: string
          id: string
          kind: string
          staff_id: string
          staff_name: string
          university_name: string
        }[]
      }
      get_staff_leaderboard:
        | {
            Args: {
              p_custom_from?: string
              p_custom_to?: string
              p_include_test?: boolean
              p_metric?: string
              p_period?: string
              p_team_id?: string
            }
            Returns: {
              admissions_count: number
              avatar_url: string
              collections_amount: number
              first_name: string
              full_name: string
              is_self: boolean
              job_title: string
              prev_rank: number
              rank: number
              rank_delta: number
              user_id: string
              value_delta: number
            }[]
          }
        | {
            Args: {
              p_end_date: string
              p_include_test?: boolean
              p_limit?: number
              p_start_date: string
            }
            Returns: {
              avatar_url: string
              full_name: string
              rank: number
              receipts_count: number
              students_count: number
              total_revenue: number
              user_id: string
            }[]
          }
      get_staff_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin_scope: string
          collections_this_month: number
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          is_sales_team: boolean
          is_support: boolean
          job_title: string
          last_sign_in_at: string
          phone: string
          reports_to: string
          reports_to_name: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      get_upcoming_celebrations_this_week: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          celebration_date: string
          days_away: number
          full_name: string
          kind: string
          user_id: string
          years: number
        }[]
      }
      haversine_distance: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      hit_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      import_programs: { Args: { p_data: Json }; Returns: Json }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_or_above: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_candidate_visible: {
        Args: { p_owner_id: string; p_student_id: string }
        Returns: boolean
      }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      lookup_candidate_for_payment: { Args: { p_query: string }; Returns: Json }
      mark_all_notifications_read: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      mark_daily_absences: { Args: { p_date?: string }; Returns: number }
      mark_notification_read: { Args: { p_id: string }; Returns: boolean }
      payroll_admissions_count: {
        Args: { p_month: string; p_user: string }
        Returns: number
      }
      payroll_archive_commission_rule: {
        Args: { p_reason: string; p_rule_id: string }
        Returns: undefined
      }
      payroll_attendance_deduction: {
        Args: {
          p_base: number
          p_deduction_days: number
          p_working_days: number
        }
        Returns: number
      }
      payroll_attendance_summary: {
        Args: { p_month: string; p_user: string }
        Returns: {
          absent_days: number
          deduction_days: number
          half_days: number
          late_days: number
          late_deduction_days: number
          not_employed_days: number
          unpaid_leave_days: number
          unresolved_dates: string[]
          unresolved_days: number
          working_days: number
        }[]
      }
      payroll_can_manage: { Args: { p_user: string }; Returns: boolean }
      payroll_collections_net: {
        Args: { p_month: string; p_user: string }
        Returns: number
      }
      payroll_commission_from_rules: {
        Args: { p_admissions: number; p_collections_net: number; p_rules: Json }
        Returns: Json
      }
      payroll_create_commission_rule: {
        Args: {
          p_amount_per_sale: number
          p_basis: string
          p_effective_from: string
          p_effective_to?: string
          p_mode: string
          p_name: string
          p_rate_percent: number
          p_target: number
          p_user: string
        }
        Returns: string
      }
      payroll_eligible_users: {
        Args: { p_month: string }
        Returns: {
          user_id: string
        }[]
      }
      payroll_late_deduction_days: {
        Args: { p_late_days: number; p_lates_per_half_day: number }
        Returns: number
      }
      payroll_month_start: { Args: { p_month: string }; Returns: string }
      payroll_refresh_line: {
        Args: { p_run_id: string; p_user: string }
        Returns: undefined
      }
      payroll_rules_snapshot: {
        Args: { p_month: string; p_user: string }
        Returns: Json
      }
      payroll_run_totals: {
        Args: { p_run_id: string }
        Returns: {
          adjustments_total: number
          base_total: number
          blocked_count: number
          commission_total: number
          deduction_total: number
          net_total: number
          staff_count: number
        }[]
      }
      payroll_set_lates_rule: {
        Args: { p_lates_per_half_day: number }
        Returns: undefined
      }
      payroll_set_override: {
        Args: { p_line_id: string; p_override: boolean; p_reason: string }
        Returns: undefined
      }
      payroll_upsert_salary: {
        Args: {
          p_base_salary: number
          p_is_payroll_enabled?: boolean
          p_last_working_day?: string
          p_notes?: string
          p_user: string
        }
        Returns: undefined
      }
      process_daily_attendance_absences: {
        Args: { p_target_date?: string }
        Returns: Json
      }
      process_daily_attendance_close: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      process_daily_celebrations: { Args: { p_date?: string }; Returns: Json }
      punch: {
        Args: {
          p_accuracy?: number
          p_client_ip?: string
          p_client_time?: string
          p_device_hash?: string
          p_kind: string
          p_lat: number
          p_lng: number
          p_note?: string
        }
        Returns: Json
      }
      recalculate_attendance_day: {
        Args: { p_date: string; p_user_id: string }
        Returns: undefined
      }
      record_payment: {
        Args: {
          p_amount: number
          p_comments: string
          p_enrollment_id: string
          p_idempotency_key?: string
          p_mode: Database["public"]["Enums"]["payment_mode"]
          p_paid_at: string
          p_payee_name: string
          p_purpose: Database["public"]["Enums"]["payment_purpose"]
          p_purpose_note: string
          p_reference_no: string
        }
        Returns: {
          amount: number
          balance_after_snapshot: number
          comments: string | null
          created_at: string
          enrollment_id: string
          fee_snapshot: number
          id: string
          idempotency_key: string | null
          mode: Database["public"]["Enums"]["payment_mode"]
          paid_at: string
          paid_before_snapshot: number
          payee_name: string | null
          pdf_path: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          purpose_note: string | null
          receipt_no: string
          received_by: string
          recorded_at: string
          reference_no: string | null
          share_enabled: boolean
          share_token: string
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
          taxable_amount: number
          vat_amount: number
          vat_rate: number
          vat_treatment: string
          vat_type: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      report_collections: {
        Args: {
          p_course_id?: string
          p_from: string
          p_mode?: string
          p_purpose?: string
          p_staff_id?: string
          p_to: string
          p_university_id?: string
        }
        Returns: Json
      }
      report_dayend: {
        Args: { p_date: string; p_staff_id?: string }
        Returns: Json
      }
      report_outstanding: {
        Args: {
          p_course_id?: string
          p_min_balance?: number
          p_staff_id?: string
          p_university_id?: string
        }
        Returns: Json
      }
      report_vat_summary: { Args: { p_year?: number }; Returns: Json }
      report_voids: {
        Args: { p_from: string; p_staff_id?: string; p_to: string }
        Returns: Json
      }
      request_candidate_transfer: {
        Args: {
          p_enrollment_id?: string
          p_reason: string
          p_student_id: string
          p_to_user: string
        }
        Returns: {
          created_at: string
          enrollment_id: string | null
          id: string
          reason: string
          requested_by: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          student_id: string
          to_user: string
        }
        SetofOptions: {
          from: "*"
          to: "transfer_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      revoke_document_upload_link: {
        Args: { p_link_id: string }
        Returns: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          last_used_at: string | null
          requested_types: string[]
          revoked_at: string | null
          student_id: string
          token: string
          upload_count: number
        }
        SetofOptions: {
          from: "*"
          to: "document_upload_links"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      rotate_enrollment_share_token: {
        Args: { p_enrollment_id: string }
        Returns: string
      }
      rotate_receipt_share_token: {
        Args: { p_payment_id: string }
        Returns: string
      }
      rotate_share_token: { Args: { p_payment_id: string }; Returns: string }
      send_celebration_wish: {
        Args: { p_celebrant_id: string; p_kind: string; p_message: string }
        Returns: {
          celebrant_id: string
          created_at: string
          from_user: string
          id: string
          kind: string
          message: string
          year: number
        }
        SetofOptions: {
          from: "*"
          to: "celebration_wishes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_enrollment_share_enabled: {
        Args: { p_enabled: boolean; p_enrollment_id: string }
        Returns: boolean
      }
      set_payment_share_enabled: {
        Args: { p_enabled: boolean; p_payment_id: string }
        Returns: boolean
      }
      team_member_ids: { Args: { p_manager: string }; Returns: string[] }
      thank_celebration_wishes: {
        Args: { p_kind: string; p_message?: string }
        Returns: number
      }
      toggle_receipt_share_enabled: {
        Args: { p_enabled?: boolean; p_payment_id: string }
        Returns: boolean
      }
      transfer_candidate:
        | {
            Args: {
              p_enrollment_id?: string
              p_reason?: string
              p_scope?: string
              p_student_id: string
              p_to_user: string
            }
            Returns: {
              at: string
              enrollment_id: string | null
              from_user: string
              id: string
              reason: string
              student_id: string
              to_user: string
              transferred_by: string
            }
            SetofOptions: {
              from: "*"
              to: "candidate_transfers"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              p_enrollment_id?: string
              p_reason?: string
              p_scope: string
              p_student_id: string
              p_to_user: string
            }
            Returns: {
              at: string
              enrollment_id: string | null
              from_user: string
              id: string
              reason: string
              student_id: string
              to_user: string
              transferred_by: string
            }
            SetofOptions: {
              from: "*"
              to: "candidate_transfers"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      update_enrollment_fee: {
        Args: {
          p_discount: number
          p_enrollment_id: string
          p_no_vat_reason?: string
          p_reason?: string
          p_total_fee: number
          p_vat_treatment?: string
        }
        Returns: Json
      }
      update_enrollment_opening_paid: {
        Args: {
          p_enrollment_id: string
          p_opening_paid: number
          p_opening_paid_note?: string
          p_reason?: string
        }
        Returns: Json
      }
      update_my_profile: {
        Args: {
          p_address?: string
          p_avatar_url?: string
          p_celebrate_anniversary?: boolean
          p_celebrate_birthday?: boolean
          p_display_name?: string
          p_dob?: string
          p_email_digest_enabled?: boolean
          p_emergency_contact_name?: string
          p_emergency_contact_phone?: string
          p_personal_email?: string
          p_phone?: string
        }
        Returns: {
          admin_scope: string
          archived_at: string | null
          avatar_url: string | null
          celebrate_anniversary: boolean
          celebrate_birthday: boolean
          created_at: string
          display_name: string | null
          email_digest_enabled: boolean
          employee_id: string | null
          full_name: string
          gender: string | null
          id: string
          is_active: boolean
          is_sales_team: boolean
          is_support: boolean
          job_title: string | null
          joining_date: string | null
          phone: string | null
          reports_to: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          work_email: string | null
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_staff_sensitive_details: {
        Args: {
          p_address?: string
          p_dob?: string
          p_emergency_contact_name?: string
          p_emergency_contact_phone?: string
          p_personal_email?: string
          p_user_id: string
        }
        Returns: Json
      }
      verify_candidate_document: {
        Args: { p_document_id: string; p_notes?: string; p_status: string }
        Returns: {
          archived_at: string | null
          created_at: string
          document_type_id: string
          file_name: string
          file_path: string
          id: string
          id_proof_kind: string | null
          mime_type: string
          notes: string | null
          original_size_bytes: number | null
          size_bytes: number
          status: string
          student_id: string
          title: string
          upload_link_id: string | null
          uploaded_by: string | null
          uploaded_via: string
          verified_at: string | null
          verified_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "candidate_documents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      visible_user_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
        }[]
      }
      void_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: {
          amount: number
          balance_after_snapshot: number
          comments: string | null
          created_at: string
          enrollment_id: string
          fee_snapshot: number
          id: string
          idempotency_key: string | null
          mode: Database["public"]["Enums"]["payment_mode"]
          paid_at: string
          paid_before_snapshot: number
          payee_name: string | null
          pdf_path: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          purpose_note: string | null
          receipt_no: string
          received_by: string
          recorded_at: string
          reference_no: string | null
          share_enabled: boolean
          share_token: string
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
          taxable_amount: number
          vat_amount: number
          vat_rate: number
          vat_treatment: string
          vat_type: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "owner" | "staff" | "super_admin" | "admin"
      enrollment_status: "active" | "completed" | "cancelled"
      payment_mode: "card" | "cash" | "link" | "bank_transfer"
      payment_purpose: "admission" | "repayment" | "other"
      payment_status: "valid" | "void"
      share_channel:
        | "whatsapp"
        | "email"
        | "web_share"
        | "sms"
        | "download"
        | "print"
        | "link_copy"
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
      app_role: ["owner", "staff", "super_admin", "admin"],
      enrollment_status: ["active", "completed", "cancelled"],
      payment_mode: ["card", "cash", "link", "bank_transfer"],
      payment_purpose: ["admission", "repayment", "other"],
      payment_status: ["valid", "void"],
      share_channel: [
        "whatsapp",
        "email",
        "web_share",
        "sms",
        "download",
        "print",
        "link_copy",
      ],
    },
  },
} as const
