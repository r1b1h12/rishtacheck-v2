export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  age?: number;
  city?: string;
  photo_url?: string;
  created_at: number;
  updated_at: number;
}

export type PreferenceCategory =
  | 'values'
  | 'lifestyle'
  | 'career'
  | 'family'
  | 'religion'
  | 'appearance'
  | 'location'
  | 'education'
  | 'finance'
  | 'other';

export interface Preference {
  id: string;
  user_id: string;
  category: PreferenceCategory;
  preference_text: string;
  is_negotiable: boolean;
}

export type ProspectStatus =
  | 'new'
  | 'in_conversation'
  | 'interested'
  | 'not_interested'
  | 'pending_family'
  | 'rejected';

export interface ScoreHistory {
  score: number;
  scored_at: number;
  note?: string;
}

export interface Prospect {
  id: string;
  user_id: string;
  name: string;
  age?: number;
  height_cm?: number;
  city?: string;
  country?: string;
  occupation?: string;
  employer?: string;
  education?: string;
  education_institution?: string;
  family_background?: string;
  num_siblings?: number;
  religion?: string;
  sect?: string;
  caste?: string;
  photo_url?: string;
  contact_info?: string;
  source?: string;
  introduced_by?: string;
  current_ai_score?: number;
  gut_score?: number;
  score_history: ScoreHistory[];
  status: ProspectStatus;
  notes?: string;
  created_at: number;
  updated_at: number;
}

export interface Conversation {
  id: string;
  prospect_id: string;
  user_id: string;
  voice_raw_transcript?: string;
  // 10 structured questions
  q1_family_values?: string;
  q2_career_ambitions?: string;
  q3_lifestyle_expectations?: string;
  q4_financial_attitudes?: string;
  q5_children_views?: string;
  q6_religion_culture?: string;
  q7_relationship_dynamics?: string;
  q8_conflict_resolution?: string;
  q9_long_term_goals?: string;
  q10_dealbreakers?: string;
  created_at: number;
  updated_at: number;
}

export interface Scorecard {
  id: string;
  prospect_id: string;
  conversation_id: string;
  alignment_score: number;
  green_flags: string[];
  red_flags: string[];
  aunty_verdict: string;
  questions_to_ask: string[];
  created_at: number;
}
