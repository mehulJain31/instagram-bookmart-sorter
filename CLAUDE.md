# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Instagram Bookmark Sorter is a Chrome extension that helps users organize their Instagram saved posts by custom categories. The extension works exclusively on Instagram's saved posts page (`instagram.com/saved/`), allowing users to tag posts with categories like Recipes, Clothing, Travel, etc.

The extension features AI-powered auto-classification using OpenAI's GPT-4 Vision API to automatically categorize posts based on their images and captions.

## Development Commands

All commands must be run from the `chrome-extension/` directory:

```bash
cd chrome-extension
```

### Environment Setup
Before building, create a `.env` file with your OpenAI API key:
```bash
cp .env.example .env
# Edit .env and add: OPENAI_API_KEY=your_key_here
```

The API key is bundled into the extension at build time via dotenv-webpack.

### Build Commands
- `npm run build` - Build for production (TypeScript compilation + Webpack bundling)
- `npm run dev` - Watch mode for development (rebuilds on file changes)
- `npm run clean` - Remove the `dist/` folder

### Loading the Extension in Chrome
1. Build the extension first: `npm run build`
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (top right toggle)
4. Click "Load unpacked"
5. Select the `chrome-extension/dist` folder

## Architecture

### Three-Part Extension Structure

The extension follows the standard Chrome Extension MV3 architecture with three main components that run in separate contexts:

1. **Content Script** (`src/content/index.ts`)
   - Injected into Instagram pages (specifically the saved posts page)
   - Monitors DOM for saved posts using MutationObserver
   - Adds category buttons (📁 icon) to each post
   - Shows category selection overlay when button is clicked
   - Extracts post metadata (ID, URL, image, caption) and saves to Chrome storage
   - Runs in the context of the Instagram webpage

2. **Popup** (`src/popup/index.ts`)
   - Browser action popup UI that appears when clicking the extension icon
   - Three tabs: Search, Categories, and Settings
   - Displays categorized posts, allows filtering/searching
   - Manages category creation and deletion
   - Exports data to JSON for backup
   - Runs in its own isolated context

3. **Background Service Worker** (`src/background/index.ts`)
   - Minimal implementation, primarily handles extension installation event
   - Listens for messages between content script and popup

### Data Storage Layer

**StorageService** (`src/shared/storage.ts`) provides centralized data access:
- Uses Chrome's `chrome.storage.local` API
- Single storage key: `instagram_bookmark_sorter`
- All data stored locally in the browser (no external servers)
- Default categories pre-configured on first install: Recipes, Clothing, Travel, Motivation, DIY

### AI Classification Layer

**OpenAIService** (`src/shared/openai.ts`) handles automatic post categorization:
- Uses GPT-4o-mini model with vision capabilities
- Analyzes both images and captions to determine categories
- `classifyPost()` - Single post classification
- `classifyBatch()` - Batch processing with rate limiting (1 post/second)
- Returns category IDs that match the post content
- Handles API errors gracefully, returning empty array on failure

**Auto-Classification Flow**:
1. Content script detects saved posts page load
2. Waits 2 seconds for page to stabilize
3. Extracts visible posts (ID, image URL, caption)
4. Sends batch to OpenAI API for classification
5. Receives category suggestions
6. Auto-saves posts with assigned categories
7. Shows progress notification to user

### TypeScript Interfaces

Defined in `src/types/index.ts`:
- `SavedPost` - Post with ID, URL, caption, imageUrl, categories array, timestamp
- `Category` - Category with ID, name, color, icon, description
- `ExtensionStorage` - Root storage object containing posts, categories, and settings
- `ExtensionSettings` - Extension configuration options
- `ContentMessage` / `PopupMessage` - Message types for cross-context communication

### Build Pipeline

Webpack (`webpack.config.js`) bundles three entry points:
- `content.js` - Content script
- `popup.js` - Popup UI script
- `background.js` - Background service worker

CopyWebpackPlugin copies static assets:
- `manifest.json` - Extension manifest
- `popup.html` - Popup UI HTML
- `content.css` - Content script styles

## Key Implementation Details

### Instagram DOM Detection
The content script uses multiple CSS selectors to find saved posts because Instagram's DOM structure changes frequently. See `findSavedPosts()` in `src/content/index.ts`:
- Primary selector: `a[href*="/p/"]` (post links)
- Fallback selectors for different Instagram layouts
- MutationObserver watches for DOM changes to handle infinite scroll

### Post ID Extraction
Post IDs are extracted from URLs using regex: `/\/p\/([^\/\?]+)/`
- Example: `https://www.instagram.com/p/ABC123/` → `ABC123`
- Used as unique identifier for posts

### Category Assignment
- Posts can belong to multiple categories
- When adding a post to a category that already exists, categories are merged (no duplicates)
- Deleting a category removes it from all posts

### Storage Pattern
All storage operations are async and use the centralized StorageService:
```typescript
await StorageService.addPost(post)
await StorageService.getStorage()
await StorageService.removeCategory(categoryId)
```

## Known Limitations

- **Instagram DOM Fragility**: Instagram frequently updates their page structure. If category buttons stop appearing, the selectors in `findSavedPosts()` may need updating.
- **Saved Posts Page Only**: Extension only functions on `instagram.com/saved/`
- **Manual Tagging**: No automatic categorization - users must manually tag each post
- **No Sync**: Data is local to the browser, not synced across devices

## TypeScript Configuration

- Target: ES2020
- Module: ESNext (bundled by Webpack)
- Strict mode enabled
- Chrome types included via `@types/chrome`
- Output directory: `dist/`
