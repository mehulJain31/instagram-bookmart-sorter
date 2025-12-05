export interface SavedPost {
  id: string;
  url: string;
  caption?: string;
  imageUrl?: string;
  categories: string[];
  timestamp: number;
  instagramId?: string;
}

export interface Category {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  description?: string;
}

export interface InstagramPost {
  id: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url: string;
  permalink: string;
  caption?: string;
  timestamp: string;
}

export interface InstagramUser {
  id: string;
  username: string;
  account_type: string;
  media_count: number;
}
