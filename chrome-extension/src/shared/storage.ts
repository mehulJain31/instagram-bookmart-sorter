import { ExtensionStorage, SavedPost, Category, ExtensionSettings } from '../types';

export class StorageService {
  private static readonly STORAGE_KEY = 'instagram_bookmark_sorter';
  
  private static getDefaultStorage(): ExtensionStorage {
    return {
      posts: [],
      categories: [
        { id: '1', name: 'Recipes', color: '#FF6B6B', icon: '🍳' },
        { id: '2', name: 'Clothing', color: '#4ECDC4', icon: '👕' },
        { id: '3', name: 'Travel', color: '#45B7D1', icon: '✈️' },
        { id: '4', name: 'Motivation', color: '#96CEB4', icon: '💪' },
        { id: '5', name: 'DIY', color: '#FFEAA7', icon: '🔨' }
      ],
      settings: {
        autoTagSuggestions: false,
        showCategoryOverlay: true,
        defaultCategories: ['Recipes', 'Clothing', 'Travel']
      }
    };
  }

  static async getStorage(): Promise<ExtensionStorage> {
    const result = await chrome.storage.local.get(this.STORAGE_KEY);
    return result[this.STORAGE_KEY] || this.getDefaultStorage();
  }

  static async updateStorage(updates: Partial<ExtensionStorage>): Promise<void> {
    const current = await this.getStorage();
    const updated = { ...current, ...updates };
    await chrome.storage.local.set({ [this.STORAGE_KEY]: updated });
  }

  static async addPost(post: SavedPost): Promise<void> {
    const storage = await this.getStorage();
    const existingIndex = storage.posts.findIndex(p => p.id === post.id);
    
    if (existingIndex >= 0) {
      const existingCategories = storage.posts[existingIndex].categories;
      const mergedCategories = [...new Set([...existingCategories, ...post.categories])];
      storage.posts[existingIndex] = { ...post, categories: mergedCategories };
    } else {
      storage.posts.push(post);
    }
    
    await this.updateStorage({ posts: storage.posts });
  }

  static async removePost(postId: string): Promise<void> {
    const storage = await this.getStorage();
    storage.posts = storage.posts.filter(p => p.id !== postId);
    await this.updateStorage({ posts: storage.posts });
  }

  static async addCategory(category: Category): Promise<void> {
    const storage = await this.getStorage();
    const existingIndex = storage.categories.findIndex(c => c.id === category.id);
    
    if (existingIndex >= 0) {
      storage.categories[existingIndex] = category;
    } else {
      storage.categories.push(category);
    }
    
    await this.updateStorage({ categories: storage.categories });
  }

  static async removeCategory(categoryId: string): Promise<void> {
    const storage = await this.getStorage();
    storage.categories = storage.categories.filter(c => c.id !== categoryId);
    storage.posts = storage.posts.map(post => ({
      ...post,
      categories: post.categories.filter(catId => catId !== categoryId)
    }));
    await this.updateStorage({ 
      categories: storage.categories,
      posts: storage.posts
    });
  }

  static async getPostsByCategory(categoryId: string): Promise<SavedPost[]> {
    const storage = await this.getStorage();
    return storage.posts.filter(post => post.categories.includes(categoryId));
  }
}
