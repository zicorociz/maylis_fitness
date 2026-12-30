
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "body_measurements": {
                  Row: {
                    "arm_cm": number | null,"calf_cm": number | null,"chest_cm": number | null,"created_at": string,"id": string,"log_date": string,"note": string,"thigh_cm": number | null,"user_id": string,"waist_cm": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arm_cm"?: number | null,"calf_cm"?: number | null,"chest_cm"?: number | null,"created_at"?: string,"id"?: string,"log_date": string,"note"?: string,"thigh_cm"?: number | null,"user_id"?: string,"waist_cm"?: number | null
                  }
                  Update: {
                    "arm_cm"?: number | null,"calf_cm"?: number | null,"chest_cm"?: number | null,"created_at"?: string,"id"?: string,"log_date"?: string,"note"?: string,"thigh_cm"?: number | null,"user_id"?: string,"waist_cm"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"exercise_logs": {
                  Row: {
                    "created_at": string,"difficulty": string,"exercise_name": string,"exercise_slug": string,"id": string,"metric": string,"session_id": string,"set_number": number,"user_id": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"difficulty"?: string,"exercise_name": string,"exercise_slug": string,"id"?: string,"metric": string,"session_id": string,"set_number": number,"user_id"?: string,"value": number
                  }
                  Update: {
                    "created_at"?: string,"difficulty"?: string,"exercise_name"?: string,"exercise_slug"?: string,"id"?: string,"metric"?: string,"session_id"?: string,"set_number"?: number,"user_id"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_logs_session_id_user_id_fkey"
      columns: ["session_id","user_id"]
isOneToOne: false
      referencedRelation: "workout_sessions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"foods": {
                  Row: {
                    "category": string,"created_at": string,"id": string,"is_favorite": boolean,"kcal": number,"name": string,"price_idr": number | null,"protein_g": number,"serving_label": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"id"?: string,"is_favorite"?: boolean,"kcal": number,"name": string,"price_idr"?: number | null,"protein_g": number,"serving_label"?: string,"user_id"?: string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"id"?: string,"is_favorite"?: boolean,"kcal"?: number,"name"?: string,"price_idr"?: number | null,"protein_g"?: number,"serving_label"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"habit_logs": {
                  Row: {
                    "done": boolean,"habit": string,"log_date": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done": boolean,"habit": string,"log_date": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "done"?: boolean,"habit"?: string,"log_date"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"meal_logs": {
                  Row: {
                    "cost_idr": number | null,"created_at": string,"food_id": string | null,"food_name": string,"id": string,"kcal": number | null,"kcal_per_serving": number,"log_date": string,"meal_type": string,"protein_g": number | null,"protein_per_serving": number,"quantity": number,"serving_label": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_idr"?: number | null,"created_at"?: string,"food_id"?: string | null,"food_name": string,"id"?: string,"kcal"?: never,"kcal_per_serving": number,"log_date": string,"meal_type": string,"protein_g"?: never,"protein_per_serving": number,"quantity"?: number,"serving_label"?: string,"user_id"?: string
                  }
                  Update: {
                    "cost_idr"?: number | null,"created_at"?: string,"food_id"?: string | null,"food_name"?: string,"id"?: string,"kcal"?: never,"kcal_per_serving"?: number,"log_date"?: string,"meal_type"?: string,"protein_g"?: never,"protein_per_serving"?: number,"quantity"?: number,"serving_label"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_logs_food_id_user_id_fkey"
      columns: ["food_id","user_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "age": number | null,"created_at": string,"display_name": string,"food_budget_max": number,"food_budget_min": number,"height_cm": number | null,"kcal_adjusted_on": string | null,"kcal_max": number,"kcal_min": number,"onboarded_at": string | null,"protein_max": number,"protein_min": number,"rest_seconds": number,"sets_per_exercise": number,"sex": string,"start_date": string,"start_weight_kg": number | null,"target_1_kg": number | null,"target_2_kg": number | null,"target_long_kg": number | null,"user_id": string,"water_target_ml": number
                  }
                  ComputedFields: never
                  Insert: {
                    "age"?: number | null,"created_at"?: string,"display_name"?: string,"food_budget_max"?: number,"food_budget_min"?: number,"height_cm"?: number | null,"kcal_adjusted_on"?: string | null,"kcal_max"?: number,"kcal_min"?: number,"onboarded_at"?: string | null,"protein_max"?: number,"protein_min"?: number,"rest_seconds"?: number,"sets_per_exercise"?: number,"sex"?: string,"start_date"?: string,"start_weight_kg"?: number | null,"target_1_kg"?: number | null,"target_2_kg"?: number | null,"target_long_kg"?: number | null,"user_id": string,"water_target_ml"?: number
                  }
                  Update: {
                    "age"?: number | null,"created_at"?: string,"display_name"?: string,"food_budget_max"?: number,"food_budget_min"?: number,"height_cm"?: number | null,"kcal_adjusted_on"?: string | null,"kcal_max"?: number,"kcal_min"?: number,"onboarded_at"?: string | null,"protein_max"?: number,"protein_min"?: number,"rest_seconds"?: number,"sets_per_exercise"?: number,"sex"?: string,"start_date"?: string,"start_weight_kg"?: number | null,"target_1_kg"?: number | null,"target_2_kg"?: number | null,"target_long_kg"?: number | null,"user_id"?: string,"water_target_ml"?: number
                  }
                  Relationships: [
                    
                  ]
                },"progress_photos": {
                  Row: {
                    "created_at": string,"id": string,"log_date": string,"pose": string,"storage_path": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"log_date": string,"pose"?: string,"storage_path": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"log_date"?: string,"pose"?: string,"storage_path"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reminders": {
                  Row: {
                    "days": (number)[],"enabled": boolean,"kind": string,"times": (string)[],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "days"?: (number)[],"enabled"?: boolean,"kind": string,"times": (string)[],"user_id"?: string
                  }
                  Update: {
                    "days"?: (number)[],"enabled"?: boolean,"kind"?: string,"times"?: (string)[],"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"water_logs": {
                  Row: {
                    "amount_ml": number,"created_at": string,"id": string,"log_date": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_ml": number,"created_at"?: string,"id"?: string,"log_date": string,"user_id"?: string
                  }
                  Update: {
                    "amount_ml"?: number,"created_at"?: string,"id"?: string,"log_date"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"weight_logs": {
                  Row: {
                    "created_at": string,"id": string,"log_date": string,"note": string,"user_id": string,"weight_kg": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"log_date": string,"note"?: string,"user_id"?: string,"weight_kg": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"log_date"?: string,"note"?: string,"user_id"?: string,"weight_kg"?: number
                  }
                  Relationships: [
                    
                  ]
                },"workout_plan_exercises": {
                  Row: {
                    "cue": string,"harder": string,"id": string,"metric": string,"name": string,"plan_id": string,"position": number,"side_label": string,"slug": string,"target_max": number,"target_min": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cue"?: string,"harder"?: string,"id"?: string,"metric": string,"name": string,"plan_id": string,"position": number,"side_label"?: string,"slug": string,"target_max": number,"target_min": number,"user_id"?: string
                  }
                  Update: {
                    "cue"?: string,"harder"?: string,"id"?: string,"metric"?: string,"name"?: string,"plan_id"?: string,"position"?: number,"side_label"?: string,"slug"?: string,"target_max"?: number,"target_min"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_plan_exercises_plan_id_user_id_fkey"
      columns: ["plan_id","user_id"]
isOneToOne: false
      referencedRelation: "workout_plans"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"workout_plans": {
                  Row: {
                    "code": string,"id": string,"kind": string,"name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"id"?: string,"kind": string,"name": string,"user_id"?: string
                  }
                  Update: {
                    "code"?: string,"id"?: string,"kind"?: string,"name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"workout_schedule": {
                  Row: {
                    "duration_min": number | null,"slot": string,"user_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "duration_min"?: number | null,"slot": string,"user_id"?: string,"weekday": number
                  }
                  Update: {
                    "duration_min"?: number | null,"slot"?: string,"user_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    
                  ]
                },"workout_sessions": {
                  Row: {
                    "difficulty": number | null,"duration_min": number | null,"finished_at": string | null,"id": string,"note": string,"plan_code": string,"plan_name": string,"session_date": string,"started_at": string,"status": string,"stop_reason": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "difficulty"?: number | null,"duration_min"?: number | null,"finished_at"?: string | null,"id"?: string,"note"?: string,"plan_code": string,"plan_name": string,"session_date": string,"started_at"?: string,"status"?: string,"stop_reason"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "difficulty"?: number | null,"duration_min"?: number | null,"finished_at"?: string | null,"id"?: string,"note"?: string,"plan_code"?: string,"plan_name"?: string,"session_date"?: string,"started_at"?: string,"status"?: string,"stop_reason"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "daily_nutrition": {
                  Row: {
                    "breakfast": boolean | null,"cost_idr": number,"dinner": boolean | null,"kcal": number | null,"log_date": string,"lunch": boolean | null,"protein_g": number | null,"snack": boolean | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"daily_water": {
                  Row: {
                    "amount_ml": number | null,"log_date": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "complete_onboarding":
{ Args: { "p_age": number,"p_display_name": string,"p_height_cm": number,"p_sex": string,"p_start_date": string,"p_target_1_kg": number,"p_target_2_kg": number,"p_target_long_kg": number,"p_weight_kg": number }; Returns: undefined
                           },
"signup_open":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
