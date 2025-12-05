import { StorageService } from '../shared/storage';
import { SavedPost, Category, ExtensionStorage } from '../types';

class PopupManager {
    private storage: ExtensionStorage | null = null;
    private selectedCategory: string | null = null;

    constructor() {
        this.storage = null;
        this.selectedCategory = null;
        this.init();
    }

    private async init() {
        await this.loadStorage();
        this.setupEventListeners();
        this.renderSettings();
        this.switchTab('search');
    }

    private setupEventListeners() {
        // Event delegation for all click events
        document.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            
            // Handle post clicks
            if (target.closest('.post-item[data-post-url]')) {
                const postElement = target.closest('.post-item[data-post-url]') as HTMLElement;
                const postUrl = postElement.getAttribute('data-post-url');
                if (postUrl) {
                    this.openPost(postUrl);
                }
                return;
            }
            
            // Handle delete category clicks
            if (target.closest('.delete-category-btn')) {
                const button = target.closest('.delete-category-btn') as HTMLElement;
                const categoryId = button.getAttribute('data-category-id');
                if (categoryId) {
                    this.removeCategory(categoryId);
                }
                return;
            }
            
            // Handle clear filter clicks
            if (target.closest('.clear-filter-btn')) {
                this.clearCategoryFilter();
                return;
            }
        });
    }

    private async loadStorage() {
        this.storage = await StorageService.getStorage();
    }

    public switchTab(tabName: string) {
        const tabs = document.querySelectorAll('.tab');
        const contents = document.querySelectorAll('.tab-content');

        tabs.forEach(tab => tab.classList.remove('active'));
        contents.forEach(content => content.classList.remove('active'));

        const activeTab = document.querySelector(`[data-tab="${tabName}"]`);
        const activeContent = document.getElementById(`${tabName}Tab`);

        if (activeTab) activeTab.classList.add('active');
        if (activeContent) activeContent.classList.add('active');

        if (tabName === 'search') {
            this.renderCategoryGrid();
        } else if (tabName === 'categories') {
            this.renderCategoriesList();
        }
    }

    private renderCategoryGrid() {
        if (!this.storage) return;

        const categoryGrid = document.getElementById('categoryGrid');
        if (!categoryGrid) return;

        categoryGrid.innerHTML = '';

        this.storage.categories.forEach(category => {
            const postCount = this.storage!.posts.filter(post => post.categories.includes(category.id)).length;

            const card = document.createElement('div');
            card.className = 'category-card';
            card.style.backgroundColor = category.color || '#e5e7eb';
            card.innerHTML = `
                <div class="category-icon">${category.icon || '📁'}</div>
                <div class="category-name">${category.name}</div>
                <div class="category-count">${postCount} posts</div>
            `;

            card.addEventListener('click', () => {
                this.selectCategory(category.id);
            });

            categoryGrid.appendChild(card);
        });
    }

    private renderCategoriesList() {
        if (!this.storage) return;

        const categoriesList = document.getElementById('categoriesList');
        if (!categoriesList) return;

        categoriesList.innerHTML = '';

        this.storage.categories.forEach(category => {
            const postCount = this.storage!.posts.filter(post => post.categories.includes(category.id)).length;

            const item = document.createElement('div');
            item.className = 'post-item';
            item.innerHTML = `
                <div style="flex: 1;">
                    <div class="post-caption">
                        <span style="margin-right: 8px;">${category.icon || '📁'}</span>
                        ${category.name}
                    </div>
                    <div class="post-date">${postCount} posts</div>
                </div>
                <button class="action-btn delete-category-btn" data-category-id="${category.id}" style="background: #ef4444; margin-left: 8px;">
                    Delete
                </button>
            `;

            item.addEventListener('click', (e) => {
                if (!(e.target as HTMLElement).classList.contains('delete-category-btn')) {
                    this.selectCategory(category.id);
                }
            });

            categoriesList.appendChild(item);
        });
    }

    private selectCategory(categoryId: string) {
        this.selectedCategory = categoryId;
        this.showPostsForCategory(categoryId);
    }

    private showPostsForCategory(categoryId: string) {
        if (!this.storage) return;

        const category = this.storage.categories.find(c => c.id === categoryId);
        const posts = this.storage.posts.filter(post => post.categories.includes(categoryId));

        const searchResults = document.getElementById('searchResults');
        if (!searchResults) return;

        if (posts.length === 0) {
            searchResults.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📭</div>
                    <div class="empty-state-text">No posts found in ${category?.name}</div>
                    <button class="action-btn clear-filter-btn">Clear Filter</button>
                </div>
            `;
            return;
        }

        const postsHtml = posts.map(post => this.createPostHtml(post)).join('');
        
        searchResults.innerHTML = `
            <div style="margin-bottom: 15px;">
                <button class="action-btn clear-filter-btn">← Back to all categories</button>
            </div>
            <div class="post-list">${postsHtml}</div>
        `;
    }

    private createPostHtml(post: SavedPost): string {
        const postCategories = post.categories.map(catId => {
            const category = this.storage!.categories.find(c => c.id === catId);
            return `<span class="post-category-tag" style="background: ${category?.color || '#e5e7eb'}; color: white;">
                ${category?.icon || '📁'} ${category?.name || 'Unknown'}
            </span>`;
        }).join('');

        return `
            <div class="post-item" data-post-url="${post.url}">
                ${post.imageUrl ? `<img src="${post.imageUrl}" class="post-image" alt="Post">` : '<div class="post-image" style="background: #f3f4f6;"></div>'}
                <div class="post-info">
                    <div class="post-caption">${post.caption || 'No caption'}</div>
                    <div class="post-date">${new Date(post.timestamp).toLocaleDateString()}</div>
                </div>
                <div class="post-categories">${postCategories}</div>
            </div>
        `;
    }

    private clearCategoryFilter() {
        this.selectedCategory = null;
        this.renderCategoryGrid();
        const searchResults = document.getElementById('searchResults');
        if (searchResults) {
            searchResults.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <div class="empty-state-text">Select a category or search to find your saved posts</div>
                    <a href="https://www.instagram.com/saved/" target="_blank" class="action-btn">Go to Instagram Saved</a>
                </div>
            `;
        }
    }

    private openPost(url: string) {
        chrome.tabs.create({ url });
    }

    public showAddCategoryDialog() {
        const name = prompt('Enter category name:');
        if (!name) return;

        const icon = prompt('Enter emoji icon (optional):') || '📁';
        const color = prompt('Enter hex color (optional):') || '#e5e7eb';

        const newCategory: Category = {
            id: Date.now().toString(),
            name,
            icon,
            color
        };

        this.addCategory(newCategory);
    }

    private async addCategory(category: Category) {
        await StorageService.addCategory(category);
        await this.loadStorage();
        this.renderCategoriesList();
        this.renderCategoryGrid();
    }

    private async removeCategory(categoryId: string) {
        if (!confirm('Are you sure? This will remove the category from all posts.')) {
            return;
        }

        await StorageService.removeCategory(categoryId);
        await this.loadStorage();
        this.renderCategoriesList();
        this.renderCategoryGrid();
    }

    public performSearch() {
        const searchInput = document.getElementById('searchInput') as HTMLInputElement;
        const query = searchInput?.value.toLowerCase() || '';
        
        if (!this.storage) return;

        let filteredPosts = this.storage.posts;

        if (this.selectedCategory) {
            filteredPosts = filteredPosts.filter(post => post.categories.includes(this.selectedCategory!));
        }

        if (query) {
            filteredPosts = filteredPosts.filter(post => 
                post.caption?.toLowerCase().includes(query) ||
                post.url.toLowerCase().includes(query)
            );
        }

        const searchResults = document.getElementById('searchResults');
        if (!searchResults) return;

        if (filteredPosts.length === 0) {
            searchResults.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <div class="empty-state-text">No posts found</div>
                    ${this.selectedCategory ? '<button class="action-btn clear-filter-btn">Clear Filter</button>' : ''}
                </div>
            `;
            return;
        }

        const postsHtml = filteredPosts.map(post => this.createPostHtml(post)).join('');
        searchResults.innerHTML = `<div class="post-list">${postsHtml}</div>`;
    }

    private renderSettings() {
        const settingsContent = document.getElementById('settingsContent');
        if (!settingsContent) return;

        settingsContent.innerHTML = `
            <div>
                <h3 style="margin: 0 0 10px 0; font-size: 16px; color: #262626;">Export Data</h3>
                <p style="font-size: 14px; color: #6b7280; margin: 5px 0;">
                    Download all your saved posts and categories as JSON
                </p>
                <button class="action-btn" id="exportBtn">Export Data</button>
            </div>
            
            <div>
                <h3 style="margin: 0 0 10px 0; font-size: 16px; color: #262626;">Clear All Data</h3>
                <p style="font-size: 14px; color: #6b7280; margin: 5px 0;">
                    Delete all saved posts and categories permanently
                </p>
                <button class="action-btn" id="clearBtn" style="background: #ef4444;">Clear All Data</button>
            </div>
            
            <div>
                <h3 style="margin: 0 0 10px 0; font-size: 16px; color: #262626;">Statistics</h3>
                <p style="font-size: 14px; color: #6b7280; margin: 5px 0;">
                    Total posts: ${this.storage?.posts.length || 0}
                </p>
                <p style="font-size: 14px; color: #6b7280; margin: 5px 0;">
                    Total categories: ${this.storage?.categories.length || 0}
                </p>
            </div>
        `;

        // Setup settings listeners
        document.getElementById('exportBtn')?.addEventListener('click', () => this.exportData());
        document.getElementById('clearBtn')?.addEventListener('click', () => this.clearAllData());
    }

    private exportData() {
        if (!this.storage) return;

        const dataStr = JSON.stringify(this.storage, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `instagram-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
    }

    private async clearAllData() {
        if (!confirm('Are you sure? This will delete all your saved posts and categories.')) {
            return;
        }

        await chrome.storage.local.clear();
        await this.loadStorage();
        this.renderCategoriesList();
        this.renderCategoryGrid();
        this.renderSettings();
        this.switchTab('search');
    }
}

// Initialize popup
const popupManager = new PopupManager();

// Setup tab switching
document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            const tabName = (e.target as HTMLElement).getAttribute('data-tab');
            if (tabName) {
                popupManager.switchTab(tabName);
            }
        });
    });

    // Setup search
    const searchInput = document.getElementById('searchInput');
    searchInput?.addEventListener('input', () => {
        popupManager.performSearch();
    });

    // Setup add category
    const addCategoryBtn = document.getElementById('addCategoryBtn');
    addCategoryBtn?.addEventListener('click', () => {
        popupManager.showAddCategoryDialog();
    });
});
