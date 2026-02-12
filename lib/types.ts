export type SourceStatus = 'active' | 'quarantined';

export type SubscriptionStatus = 'free' | 'standard' | 'plus' | 'premium' | 'trial';

export interface Team {
  id: string;
  key: string;
  sport_id: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  primary_team_id: string | null;
  secondary_team_ids: string[] | null;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string | null;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Feature {
  id: string;
  key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface SubscriptionFeature {
  subscription_status: SubscriptionStatus;
  feature_id: string;
  feature?: Feature;
}


export interface Source {
  id: string;
  name: string;
  url: string;
  team_id: string;
  logo_url?: string;
  keywords?: string[];
  content_selector?: string;
  article_link_selector?: string;
  status: SourceStatus;
  consecutive_failures: number;
  quarantine_threshold: number;
}

export type TeamKey = 'river-plate';
export type SportKey = 'soccer';

export interface SourceMeta {
  id: string;
  name: string;
  logoUrl?: string;
}

export interface BaseFeedItem {
  id: string;
  type: 'news' | 'news_group' | 'ephemeris' | 'photo_of_day';
  teamId: string;
  createdAt: string;
}

export interface ArticleLink {
  id: string;
  title: string;
  originalUrl: string;
  source: {
    name: string;
  };
}

export interface NewsItem extends BaseFeedItem {
  type: 'news';
  title: string;
  aiSummary: string;
  publishedAt: string;
  originalUrl: string;
  source: {
    name: string;
  };
}

export interface GroupedNewsItem extends BaseFeedItem {
  type: 'news_group';
  title: string;
  aiSummary: string;
  shortSummary?: string;
  publishedAt: string;
  articles: ArticleLink[];
  imageUrl?: string;
  rivalSentiment?: 'NEGATIVE' | 'NEUTRAL' | 'POSITIVE';
}

export interface EphemerisItem extends BaseFeedItem {
  type: 'ephemeris';
  title: string;
  shortSummary: string;
  detail: string;
}

export interface PhotoOfDayItem extends BaseFeedItem {
  type: 'photo_of_day';
  imageUrl: string;
  caption: string;
  originalPostUrl: string;
}

export type FeedItem = NewsItem | GroupedNewsItem | EphemerisItem | PhotoOfDayItem;

export interface Efemeride {
  date: string;
  year: number;
  title: string;
  description: string;
  type: 'match' | 'birth' | 'title' | 'generic';
}