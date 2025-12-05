export interface SavedPost {
  id: string;
  url: string;
  caption?: string;
  imageUrl?: string;
  categories: string[];
  timestamp: number;
  tags?: string[];
}

export interface Category {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  description?: string;
}

export interface ExtensionStorage {
  posts: SavedPost[];
  categories: Category[];
  settings: ExtensionSettings;
}

export interface ExtensionSettings {
  autoTagSuggestions: boolean;
  showCategoryOverlay: boolean;
  defaultCategories: string[];
}

export interface ContentMessage {
  type: 'ADD_CATEGORY' | 'REMOVE_CATEGORY' | 'GET_POSTS' | 'GET_CATEGORIES' | 'UPDATE_SETTINGS';
  payload?: any;
}

export interface PopupMessage {
  type: 'POSTS_UPDATED' | 'CATEGORIES_UPDATED' | 'SETTINGS_UPDATED';
  payload?: any;
}
