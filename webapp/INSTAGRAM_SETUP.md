# Instagram OAuth Setup Guide

To use Instagram Login, you need to create an Instagram App and configure OAuth.

## Step 1: Create a Facebook/Instagram App

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click "My Apps" → "Create App"
3. Choose "Consumer" as the app type
4. Fill in app details:
   - App Name: "Instagram Bookmark Sorter"
   - App Contact Email: Your email
5. Click "Create App"

## Step 2: Add Instagram Basic Display

1. In your app dashboard, scroll to "Add Products"
2. Find "Instagram Basic Display" and click "Set Up"
3. Click "Create New App" in the Instagram Basic Display settings
4. Fill in the required fields:
   - Display Name: "Instagram Bookmark Sorter"
   - Valid OAuth Redirect URIs: `http://localhost:3000/api/auth/callback/instagram`
   - Deauthorize Callback URL: `http://localhost:3000/api/auth/deauthorize`
   - Data Deletion Request URL: `http://localhost:3000/api/auth/delete`
5. Click "Save Changes"

## Step 3: Get Your Credentials

1. In Instagram Basic Display settings, you'll see:
   - **Instagram App ID** (this is your CLIENT_ID)
   - **Instagram App Secret** (this is your CLIENT_SECRET)
2. Copy these values

## Step 4: Add Instagram Tester

1. In Instagram Basic Display, go to "Roles" → "Roles"
2. Scroll to "Instagram Testers"
3. Click "Add Instagram Testers"
4. Enter your Instagram username
5. Open Instagram app on your phone → Settings → Apps and Websites → Tester Invites
6. Accept the invite

## Step 5: Configure Your Webapp

1. Open `/webapp/.env.local`
2. Replace the placeholder values:
   ```
   INSTAGRAM_CLIENT_ID=your_instagram_app_id_here
   INSTAGRAM_CLIENT_SECRET=your_instagram_app_secret_here
   ```

3. Generate a NextAuth secret:
   ```bash
   openssl rand -base64 32
   ```
   Add it to `.env.local`:
   ```
   NEXTAUTH_SECRET=generated_secret_here
   ```

## Step 6: Test the Integration

1. Start the dev server: `npm run dev`
2. Visit `http://localhost:3000`
3. Click "Login with Instagram"
4. Authorize the app
5. You should be redirected back to the app with access to your media

## API Permissions

The Instagram Basic Display API provides:
- `user_profile` - Basic profile info (username, account type)
- `user_media` - Access to user's media (posts, images, captions)

## Important Notes

- Instagram Basic Display is for **personal accounts** only
- For business accounts, use Instagram Graph API instead
- The API only returns the last 25 media items by default
- You can paginate through all media using the `next` cursor

## Troubleshooting

**"Invalid OAuth Redirect URI"**
- Make sure the redirect URI in Facebook App matches exactly: `http://localhost:3000/api/auth/callback/instagram`

**"This app cannot be installed because it has not been reviewed"**
- Add yourself as an Instagram Tester (see Step 4)

**"Access token is invalid"**
- Tokens expire after 1 hour. Re-authenticate to get a new token
- For long-lived tokens (60 days), we can add token exchange logic
