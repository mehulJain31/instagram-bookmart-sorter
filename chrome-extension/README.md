# Instagram Bookmark Sorter Chrome Extension

A Chrome extension that helps you organize your Instagram saved posts by categories, making it easy to find recipes, clothing items, travel inspiration, and more.

## Features

- **AI-Powered Auto-Classification**: Automatically categorize your saved posts using GPT-4 Vision
- **Category Management**: Create custom categories (Recipes, Clothing, Travel, etc.)
- **Quick Tagging**: Add saved posts to categories with one click on Instagram
- **Search & Filter**: Find posts by category or search through captions
- **Local Storage**: All data stored locally in your browser
- **Export/Import**: Backup your categorized posts as JSON

## Installation

### Prerequisites
- Node.js 16+ and npm installed
- Chrome browser
- OpenAI API key (for auto-classification feature)

### Setup OpenAI API Key

1. **Get an API Key**:
   - Go to [OpenAI Platform](https://platform.openai.com/api-keys)
   - Create an account or sign in
   - Generate a new API key

2. **Configure the Extension**:
   ```bash
   cd chrome-extension
   cp .env.example .env
   # Edit .env and add your API key:
   # OPENAI_API_KEY=your_actual_api_key_here
   ```

### Build Instructions

1. **Install Dependencies**:
   ```bash
   cd chrome-extension
   npm install
   ```

2. **Build the Extension**:
   ```bash
   npm run build
   ```
   This creates the `dist/` folder with compiled files.

3. **Load in Chrome**:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right toggle)
   - Click "Load unpacked"
   - Select the `chrome-extension/dist` folder

4. **Grant Permissions**:
   - Navigate to Instagram and go to your saved posts
   - The extension will automatically add category buttons to posts

## Usage

### Auto-Classification (AI-Powered)
1. Go to your Instagram saved posts (`instagram.com/saved/`)
2. The extension automatically analyzes visible posts using GPT-4 Vision
3. Posts are categorized based on their images and captions
4. A progress notification appears in the top-right corner
5. Classified posts are automatically saved to appropriate categories

**Note**: Auto-classification processes visible posts only and includes a 1-second delay between API calls to respect rate limits.

### Manual Tagging
1. Go to your Instagram saved posts (`instagram.com/saved/`)
2. Click the 📁 button on any post
3. Select a category from the popup
4. Post is automatically saved and categorized

### Managing Categories
1. Click the extension icon in Chrome toolbar
2. Go to "Categories" tab
3. Add new categories with custom icons and colors
4. Delete unwanted categories

### Searching Posts
1. Open the extension popup
2. Use the search bar to find posts by caption
3. Click category cards to filter by specific categories
4. Click any post to open it in Instagram

## Development

### Project Structure
```
chrome-extension/
├── src/
│   ├── content/         # Instagram page integration
│   ├── popup/          # Extension popup UI
│   ├── background/     # Background service worker
│   ├── shared/         # Shared utilities
│   └── types/          # TypeScript definitions
├── dist/               # Built extension files
├── manifest.json       # Extension manifest
├── webpack.config.js   # Build configuration
└── tsconfig.json      # TypeScript configuration
```

### Development Commands
```bash
# Build for production
npm run build

# Watch mode for development
npm run dev

# Clean build files
npm run clean
```

## Known Limitations

- **DOM Changes**: Instagram frequently updates their page structure. If category buttons don't appear, the extension may need updating.
- **Saved Posts Page**: Only works on the Instagram saved posts page (`instagram.com/saved/`)
- **API Costs**: Auto-classification uses OpenAI's GPT-4o-mini API which has associated costs (approximately $0.15 per 1000 images)
- **Rate Limiting**: Auto-classification processes one post per second to avoid API rate limits
- **Visible Posts Only**: Auto-classification only processes posts currently visible on the page (scroll to load more)

## Data Storage

All data is stored locally in Chrome's extension storage:
- Posts and categories are saved as JSON
- No data is sent to external servers
- Export functionality for backup purposes

## Future Enhancements

- AI-powered auto-tagging suggestions
- Bulk categorization tools
- Sync across devices
- Mobile support
- Advanced filtering options

## Troubleshooting

**Extension not working?**
1. Ensure you're on `instagram.com/saved/`
2. Refresh the page after enabling the extension
3. Check Chrome developer console for errors
4. Try disabling other Instagram extensions that might conflict

**Lost data?**
1. Use the "Export Data" feature in Settings tab
2. Keep regular backups of your categorized posts

## Privacy

This extension:
- Only accesses Instagram saved posts page
- Stores data locally in your browser
- Does not collect or transmit any personal data
- Does not access Instagram's private API
