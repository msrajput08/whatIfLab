export interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  PUBLIC_SITE_URL: string;
  INGESTION_ENABLED?: string;
  MAX_ITEMS_PER_RUN?: string;
  MAX_DAILY_INGESTIONS?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  ADMIN_EMAILS?: string;
  ENVIRONMENT?: string;
  RELEASE_SHA?: string;
  ADSENSE_PUBLISHER_ID?: string;
  ADSENSE_APPROVED?: string;
  CMP_PROVIDER?: string;
}
export interface Story {
  id: string;
  url: string;
  title: string;
  source_id: string;
  topic: string;
  country: string | null;
  region: string | null;
  language: string;
  published_at: string;
  updated_at: string;
  fetched_at: string;
  cluster_key: string;
  status: 'draft' | 'published' | 'retracted';
  source_status: string;
  geo_inferred: number;
  correction: string | null;
  revision: number;
  related_tool: string | null;
}
export interface Snapshot<T> {
  fetchedAt: string;
  sourceDate: string | null;
  data: T;
}
