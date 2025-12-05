console.log('Instagram Bookmark Sorter: Content script loaded successfully!');

import { StorageService } from '../shared/storage';
import { OpenAIService } from '../shared/openai';
import { SavedPost, Category } from '../types';

class InstagramContentScript {
  private categories: Category[] = [];
  private overlayElement: HTMLElement | null = null;
  private isAutoClassifying: boolean = false;
  private autoClassificationShown: boolean = false;

  constructor() {
    this.init();
  }

  private async init() {
    await this.loadCategories();
    this.setupMutationObserver();
    this.processCurrentPage();

    // Trigger auto-classification after a short delay to let page load
    setTimeout(() => this.startAutoClassification(), 2000);
  }

  private async loadCategories() {
    const storage = await StorageService.getStorage();
    this.categories = storage.categories;
  }

  private setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          this.processCurrentPage();
        }
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  private processCurrentPage() {
    console.log('Instagram Bookmark Sorter: Processing page', window.location.href);
    
    if (this.isSavedPostsPage()) {
      console.log('Instagram Bookmark Sorter: Detected saved posts page');
      this.addCategoryButtonsToPosts();
    } else {
      console.log('Instagram Bookmark Sorter: Not on saved posts page');
    }
  }

  private isSavedPostsPage(): boolean {
    const isSaved = window.location.href.includes('/saved/') || 
           window.location.pathname.includes('/saved/');
    console.log('Instagram Bookmark Sorter: Saved page check:', isSaved);
    return isSaved;
  }

  private addCategoryButtonsToPosts() {
    const posts = this.findSavedPosts();
    posts.forEach(post => {
      if (!post.hasAttribute('data-categories-added')) {
        this.addCategoryButton(post);
        post.setAttribute('data-categories-added', 'true');
      }
    });
  }

  private findSavedPosts(): HTMLElement[] {
    console.log('Instagram Bookmark Sorter: Looking for posts...');
    const selectors = [
      'a[href*="/p/"]', // Primary selector for post links
      'a[href*="/reel/"]', // For reels
      'div.x1lliihq.x1n2onr6.xh8yej3.x4gyw5p.x1mpyi22.x1j53mea a', // Container + link
      'div._ac7v a', // Grid container + link
      'article a[href*="/p/"]', // Article wrapper + post link
      'div[class*="x1lliihq"] a[href*="/p/"]', // Any container with x1lliihq class
      'div[class*="_ac7v"] a[href*="/p/"]' // Any container with _ac7v class
    ];

    for (const selector of selectors) {
      const elements = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
      console.log(`Instagram Bookmark Sorter: Selector "${selector}" found ${elements.length} elements`);
      if (elements.length > 0) {
        console.log('Instagram Bookmark Sorter: Using selector:', selector);
        return elements;
      }
    }

    // Debug: Log all potential post containers
    console.log('Instagram Bookmark Sorter: Debug - checking for any links with /p/ or /reel/');
    const allLinks = Array.from(document.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]'));
    console.log('Instagram Bookmark Sorter: Found post/reel links:', allLinks.length);
    
    // Try to find parent containers of these links
    const potentialPosts = allLinks.map(link => {
      let parent = link.parentElement;
      while (parent && parent !== document.body) {
        if (parent.offsetHeight > 100 && parent.offsetWidth > 100) {
          return parent as HTMLElement;
        }
        parent = parent.parentElement;
      }
      return null;
    }).filter(p => p !== null) as HTMLElement[];
    
    console.log('Instagram Bookmark Sorter: Found potential post containers:', potentialPosts.length);
    return potentialPosts;
  }

  private addCategoryButton(postElement: HTMLElement) {
    console.log('Instagram Bookmark Sorter: Adding category button to:', postElement);
    
    // Find the actual post container (not the link itself)
    let postContainer = postElement;
    if (postElement.tagName === 'A') {
      // For links, find the parent container that has the post
      const closestContainer = postElement.closest('div.x1lliihq.x1n2onr6.xh8yej3.x4gyw5p.x1mpyi22.x1j53mea') || 
                              postElement.closest('div._ac7v');
      postContainer = (closestContainer as HTMLElement) || (postElement.parentElement as HTMLElement) || postElement;
    }
    
    console.log('Instagram Bookmark Sorter: Using container:', postContainer);
    
    // Create the button
    const button = document.createElement('div');
    button.innerHTML = '📁';
    button.title = 'Add to categories';
    button.style.cssText = `
      position: absolute !important;
      top: 8px !important;
      right: 8px !important;
      background: rgba(0, 0, 0, 0.8) !important;
      color: white !important;
      width: 32px !important;
      height: 32px !important;
      border-radius: 50% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      cursor: pointer !important;
      z-index: 9999 !important;
      font-size: 14px !important;
      transition: all 0.2s ease !important;
      pointer-events: auto !important;
    `;
    
    // Make container relative if needed
    const containerStyle = getComputedStyle(postContainer);
    if (containerStyle.position === 'static') {
      postContainer.style.position = 'relative';
    }
    
    // Add button to container
    postContainer.appendChild(button);
    console.log('Instagram Bookmark Sorter: Button added successfully!');
    
    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Instagram Bookmark Sorter: Button clicked!');
      console.log('Instagram Bookmark Sorter: Post element:', postElement);
      const postId = this.extractPostId(postElement);
      console.log('Instagram Bookmark Sorter: Extracted post ID:', postId);
      if (postId) {
        console.log('Instagram Bookmark Sorter: Showing overlay for post:', postId);
        this.showCategoryOverlay(postId, postElement);
      } else {
        console.log('Instagram Bookmark Sorter: Could not extract post ID!');
      }
    });
    
    // Add hover effects
    button.addEventListener('mouseenter', () => {
      button.style.background = 'rgba(0, 0, 0, 0.9)';
      button.style.transform = 'scale(1.1)';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.background = 'rgba(0, 0, 0, 0.8)';
      button.style.transform = 'scale(1)';
    });
  }

  private extractPostId(postElement: HTMLElement): string | null {
    console.log('Instagram Bookmark Sorter: Extracting post ID from:', postElement);
    
    // If postElement is already a link, extract from it directly
    if (postElement.tagName === 'A' && postElement.hasAttribute('href')) {
      const href = (postElement as HTMLAnchorElement).href;
      console.log('Instagram Bookmark Sorter: Direct link href:', href);
      const match = href.match(/\/p\/([^\/\?]+)/);
      if (match) {
        console.log('Instagram Bookmark Sorter: Extracted ID from direct link:', match[1]);
        return match[1];
      }
    }
    
    // Otherwise, look for a child link
    const link = postElement.querySelector('a[href*="/p/"]') as HTMLAnchorElement;
    if (link && link.href) {
      console.log('Instagram Bookmark Sorter: Found child link href:', link.href);
      const match = link.href.match(/\/p\/([^\/\?]+)/);
      if (match) {
        console.log('Instagram Bookmark Sorter: Extracted ID from child link:', match[1]);
        return match[1];
      }
    }
    
    console.log('Instagram Bookmark Sorter: No post ID found');
    return null;
  }

  private showCategoryOverlay(postId: string, postElement: HTMLElement) {
    if (this.overlayElement) {
      this.overlayElement.remove();
    }

    this.overlayElement = document.createElement('div');
    this.overlayElement.className = 'instagram-category-overlay';
    this.overlayElement.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border-radius: 12px;
      padding: 20px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
      z-index: 10000;
      min-width: 300px;
      max-width: 400px;
    `;

    const overlayContent = this.createOverlayContent(postId, postElement);
    this.overlayElement.appendChild(overlayContent);

    document.body.appendChild(this.overlayElement);

    this.addBackdrop();
  }

  private createOverlayContent(postId: string, postElement: HTMLElement): HTMLElement {
    const container = document.createElement('div');

    const header = document.createElement('h3');
    header.textContent = 'Add to Categories';
    header.style.cssText = `
      margin: 0 0 15px 0;
      font-size: 18px;
      font-weight: 600;
      color: #262626;
    `;

    container.appendChild(header);

    const categoriesList = document.createElement('div');
    categoriesList.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 15px;
    `;

    this.categories.forEach(category => {
      const categoryItem = this.createCategoryItem(category, postId, postElement);
      categoriesList.appendChild(categoryItem);
    });

    container.appendChild(categoriesList);

    const closeButton = document.createElement('button');
    closeButton.textContent = 'Close';
    closeButton.style.cssText = `
      background: #ef4444;
      color: white;
      border: none;
      border-radius: 6px;
      padding: 8px 16px;
      cursor: pointer;
      font-size: 14px;
      width: 100%;
    `;

    closeButton.addEventListener('click', () => {
      this.hideOverlay();
    });

    container.appendChild(closeButton);

    return container;
  }

  private createCategoryItem(category: Category, postId: string, postElement: HTMLElement): HTMLElement {
    const item = document.createElement('div');
    item.style.cssText = `
      display: flex;
      align-items: center;
      padding: 8px 12px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.2s ease;
      border: 1px solid #e5e7eb;
    `;

    const icon = document.createElement('span');
    icon.textContent = category.icon || '📁';
    icon.style.marginRight = '8px';

    const name = document.createElement('span');
    name.textContent = category.name;
    name.style.flex = '1';
    name.style.color = '#262626';

    item.appendChild(icon);
    item.appendChild(name);

    item.addEventListener('click', async () => {
      await this.savePostToCategory(postId, postElement, category.id);
      this.hideOverlay();
    });

    item.addEventListener('mouseenter', () => {
      item.style.background = '#f3f4f6';
    });

    item.addEventListener('mouseleave', () => {
      item.style.background = 'white';
    });

    return item;
  }

  private async savePostToCategory(postId: string, postElement: HTMLElement, categoryId: string) {
    const postUrl = this.extractPostUrl(postElement);
    const imageUrl = this.extractImageUrl(postElement);
    const caption = this.extractCaption(postElement);

    const savedPost: SavedPost = {
      id: postId,
      url: postUrl || `https://www.instagram.com/p/${postId}/`,
      caption: caption || undefined,
      imageUrl: imageUrl || undefined,
      categories: [categoryId],
      timestamp: Date.now()
    };

    await StorageService.addPost(savedPost);

    // Find the proper container for the success message
    let postContainer = postElement;
    if (postElement.tagName === 'A') {
      const closestContainer = postElement.closest('div.x1lliihq.x1n2onr6.xh8yej3.x4gyw5p.x1mpyi22.x1j53mea') ||
                              postElement.closest('div._ac7v');
      postContainer = (closestContainer as HTMLElement) || (postElement.parentElement as HTMLElement) || postElement;
    }

    this.showSuccessMessage(postContainer, categoryId);
  }

  private extractPostUrl(postElement: HTMLElement): string | null {
    // If postElement is already a link, extract from it directly
    if (postElement.tagName === 'A' && postElement.hasAttribute('href')) {
      const href = (postElement as HTMLAnchorElement).href;
      // Convert relative URL to absolute if needed
      if (href.startsWith('/')) {
        return `https://www.instagram.com${href}`;
      }
      return href;
    }
    
    // Otherwise, look for a child link
    const link = postElement.querySelector('a[href*="/p/"]') as HTMLAnchorElement;
    return link?.href || null;
  }

  private extractImageUrl(postElement: HTMLElement): string | null {
    const img = postElement.querySelector('img') as HTMLImageElement;
    return img?.src || null;
  }

  private extractCaption(postElement: HTMLElement): string | null {
    const captionElement = postElement.querySelector('h1, span, div[aria-label]') as HTMLElement;
    return captionElement?.textContent?.trim() || null;
  }

  private showSuccessMessage(postContainer: HTMLElement, categoryId: string) {
    const category = this.categories.find(c => c.id === categoryId);
    const message = document.createElement('div');
    message.textContent = `Added to ${category?.name || 'category'}`;
    message.style.cssText = `
      position: absolute !important;
      top: 50px !important;
      right: 8px !important;
      background: #10b981 !important;
      color: white !important;
      padding: 6px 12px !important;
      border-radius: 6px !important;
      font-size: 12px !important;
      z-index: 10001 !important;
      animation: fadeInOut 2s ease !important;
      pointer-events: none !important;
    `;

    // Ensure container has relative positioning
    const containerStyle = getComputedStyle(postContainer);
    if (containerStyle.position === 'static') {
      postContainer.style.position = 'relative';
    }

    postContainer.appendChild(message);

    setTimeout(() => {
      message.remove();
    }, 2000);
  }

  private addBackdrop() {
    const backdrop = document.createElement('div');
    backdrop.className = 'instagram-category-backdrop';
    backdrop.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      z-index: 9999;
    `;

    backdrop.addEventListener('click', () => {
      this.hideOverlay();
    });

    document.body.appendChild(backdrop);
  }

  private hideOverlay() {
    if (this.overlayElement) {
      this.overlayElement.remove();
      this.overlayElement = null;
    }

    const backdrop = document.querySelector('.instagram-category-backdrop');
    if (backdrop) {
      backdrop.remove();
    }
  }

  private async startAutoClassification() {
    // Only run on saved posts page
    if (!this.isSavedPostsPage()) {
      console.log('Instagram Bookmark Sorter: Not on saved posts page, skipping auto-classification');
      return;
    }

    // Only run once per page load
    if (this.autoClassificationShown) {
      console.log('Instagram Bookmark Sorter: Auto-classification already run');
      return;
    }

    this.autoClassificationShown = true;
    this.isAutoClassifying = true;

    console.log('Instagram Bookmark Sorter: Starting auto-classification...');

    // Show progress notification
    const progressNotification = this.showProgressNotification();

    try {
      // Get all visible posts
      const postElements = this.findSavedPosts();
      console.log(`Instagram Bookmark Sorter: Found ${postElements.length} posts to classify`);

      // Extract post data
      const postsToClassify = postElements
        .map(element => {
          const postId = this.extractPostId(element);
          const imageUrl = this.extractImageUrl(element);
          const caption = this.extractCaption(element);

          if (!postId || !imageUrl) return null;

          return { id: postId, imageUrl, caption };
        })
        .filter((post): post is { id: string; imageUrl: string; caption: string | null } => post !== null);

      if (postsToClassify.length === 0) {
        this.updateProgressNotification(progressNotification, 'No posts found to classify', true);
        return;
      }

      console.log(`Instagram Bookmark Sorter: Classifying ${postsToClassify.length} posts...`);

      // Classify posts in batch
      const classifications = await OpenAIService.classifyBatch(
        postsToClassify,
        this.categories,
        (completed, total) => {
          this.updateProgressNotification(
            progressNotification,
            `Classifying posts: ${completed}/${total}`
          );
        }
      );

      // Save classifications
      let savedCount = 0;
      for (const [postId, categoryIds] of classifications.entries()) {
        const post = postsToClassify.find(p => p.id === postId);
        if (!post) continue;

        const savedPost: SavedPost = {
          id: postId,
          url: `https://www.instagram.com/p/${postId}/`,
          caption: post.caption || undefined,
          imageUrl: post.imageUrl,
          categories: categoryIds,
          timestamp: Date.now()
        };

        await StorageService.addPost(savedPost);
        savedCount++;
      }

      this.updateProgressNotification(
        progressNotification,
        `✓ Classified ${savedCount} posts successfully!`,
        true
      );

      console.log(`Instagram Bookmark Sorter: Auto-classification complete. Saved ${savedCount} posts.`);

    } catch (error) {
      console.error('Instagram Bookmark Sorter: Auto-classification error:', error);
      this.updateProgressNotification(
        progressNotification,
        '✗ Classification failed. Check console for details.',
        true
      );
    } finally {
      this.isAutoClassifying = false;
    }
  }

  private showProgressNotification(): HTMLElement {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed !important;
      top: 20px !important;
      right: 20px !important;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
      color: white !important;
      padding: 15px 20px !important;
      border-radius: 8px !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
      z-index: 10002 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: 14px !important;
      font-weight: 500 !important;
      min-width: 250px !important;
      animation: slideInRight 0.3s ease !important;
    `;
    notification.textContent = 'Starting auto-classification...';

    document.body.appendChild(notification);
    return notification;
  }

  private updateProgressNotification(notification: HTMLElement, message: string, autoHide: boolean = false) {
    notification.textContent = message;

    if (autoHide) {
      setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
      }, 3000);
    }
  }
}

new InstagramContentScript();
