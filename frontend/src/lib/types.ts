export interface HealthStatus {
  status: string;
  app_name: string;
  environment: string;
  database: string;
  database_error?: string | null;
  pgvector_enabled: boolean;
  redis_configured: boolean;
  langfuse_enabled: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  industry?: string | null;
  description?: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  workspace_id: string;
  name: string;
  category?: string | null;
  price?: number | null;
  currency: string;
  short_description?: string | null;
  description: string;
  image_url?: string | null;
  images: string[];
  product_url?: string | null;
  ingredients: string[];
  verified_info?: string | null;
  approved_claims: string[];
  prohibited_claims: string[];
  target_audience?: string | null;
  brand_voice?: string | null;
  positioning?: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResearchSource {
  id: string;
  workspace_id: string;
  product_id?: string | null;
  source_type: string;
  title: string;
  source_url?: string | null;
  raw_content?: string | null;
  status: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ResearchInsight {
  id: string;
  workspace_id: string;
  product_id?: string | null;
  source_id?: string | null;
  insight_type: string;
  title: string;
  description: string;
  evidence_excerpt?: string | null;
  confidence?: number | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ResearchRunResult {
  query: string;
  sources_created: number;
  insights_created: number;
  provider_status: Record<string, string>;
  sources: ResearchSource[];
  insights: ResearchInsight[];
}

export interface CreativeOpportunity {
  id: string;
  workspace_id: string;
  product_id: string;
  title: string;
  creative_format: string;
  target_audience: string;
  angle: string;
  rationale: string;
  opening_hook: string;
  testing_hypothesis: string;
  supporting_evidence: Array<{ source_title?: string; excerpt?: string }>;
  priority_rank: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CreativeBrief {
  id: string;
  workspace_id: string;
  product_id: string;
  opportunity_id?: string | null;
  title: string;
  creative_format: string;
  target_platform: string;
  hooks: string[];
  script: string;
  storyboard: Array<{ scene?: number; duration?: string; visual?: string; overlay?: string }>;
  voiceover?: string | null;
  on_screen_text: string[];
  visual_direction?: string | null;
  cta?: string | null;
  compliance_flags: string[];
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CreativeVariation {
  id: string;
  workspace_id: string;
  brief_id: string;
  label: string;
  hook: string;
  script: string;
  on_screen_text: string[];
  cta?: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CreativeFormatComparison {
  creative_format: string;
  records: number;
  total_spend: number;
  total_impressions: number;
  total_clicks: number;
  total_conversions: number;
  ctr: number;
  avg_roas?: number | null;
  avg_hook_rate?: number | null;
  avg_hold_rate?: number | null;
}

export interface CreativePerformanceSummary {
  total_spend: number;
  total_conversions: number;
  overall_roas?: number | null;
  by_format: CreativeFormatComparison[];
  top_format?: string | null;
  learnings: string[];
}

export interface CreativePerformance {
  id: string;
  workspace_id: string;
  brief_id: string;
  channel: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas?: number | null;
  hook_rate?: number | null;
  hold_rate?: number | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}
