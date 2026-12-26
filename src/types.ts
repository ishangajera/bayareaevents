export interface FamilyEvent {
  id: string;
  title: string;
  description: string;
  start: string;
  end: string | null;
  time_known: boolean;
  venue: string;
  city: string;
  region: string;
  lat: number | null;
  lon: number | null;
  category: string;
  age_group: string;
  price: string;
  community: string;
  source_name: string;
  source_url: string;
  registration_url: string | null;
  recovered: boolean;
}

export type SourceRootCause =
  | 'healthy'
  | 'moved_url'
  | 'dynamic_js'
  | 'waf_blocked'
  | 'parser_gap'
  | 'code_bug'
  | 'zero_events'
  | 'network_error'
  | 'none';

export interface SourceStatus {
  name: string;
  url: string;
  new_url: string;
  region: string;
  community: string;
  original_status: string;
  status_after: string;
  http_status: number | null;
  original_found: number;
  recovered_found: number;
  parser: string;
  original_error: string | null;
  root_cause: SourceRootCause;
  diagnosis: string;
  fix_action: string;
  duration_seconds: number;
}

export interface FeedSummary {
  original_events: number;
  cleaned_events: number;
  recovered_events: number;
  noise_removed: number;
  venues_enriched: number;
  coords_enriched: number;
  pinned_events: number;
  sources_total: number;
  original_working: number;
  original_errors: number;
  original_zero: number;
  original_dynamic: number;
  fixed_sources: number;
  working_after: number;
}

export interface FeedPayload {
  generated_at: string;
  original_generated_at: string;
  summary: FeedSummary;
  events: FamilyEvent[];
  source_status: SourceStatus[];
}

export interface LiveProbeResult {
  url: string;
  ok: boolean;
  http_status: number | null;
  content_type: string;
  bytes: number;
  duration_ms: number;
  detected_formats: string[];
  waf_detected: boolean;
  error: string | null;
  checked_at: string;
}

export interface PersonalSource {
  id: string;
  name: string;
  url: string;
  added_at: string;
  last_probe?: LiveProbeResult;
}

export type AppView = 'events' | 'calendar' | 'map' | 'planner' | 'sources';

export interface EventFilters {
  region: string;
  category: string;
  age: string;
  when: '7' | '14' | '30' | '90' | 'all';
  price: 'all' | 'free';
  specificDate: string;
  search: string;
  onlyRecovered: boolean;
}
