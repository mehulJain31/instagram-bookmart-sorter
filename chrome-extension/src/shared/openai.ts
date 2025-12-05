import { Category } from '../types';

export class OpenAIService {
  private static readonly API_KEY = process.env.OPENAI_API_KEY;
  private static readonly API_URL = 'https://api.openai.com/v1/chat/completions';

  /**
   * Classify a post based on its image and caption
   * @param imageUrl URL of the post image
   * @param caption Text caption of the post
   * @param categories Available categories to choose from
   * @returns Array of category IDs that match the post
   */
  static async classifyPost(
    imageUrl: string,
    caption: string | null,
    categories: Category[]
  ): Promise<string[]> {
    if (!this.API_KEY) {
      console.error('OpenAI API key not configured');
      return [];
    }

    try {
      const categoryDescriptions = categories.map(cat =>
        `- ${cat.name} (${cat.icon}): ${cat.description || 'General category'}`
      ).join('\n');

      const prompt = `You are helping categorize Instagram saved posts.

Available categories:
${categoryDescriptions}

Post caption: "${caption || 'No caption'}"

Based on the image and caption, which categories best fit this post?
Return ONLY the category names that match, as a comma-separated list.
If none match well, return "Other".`;

      const messages: any[] = [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: prompt
            }
          ]
        }
      ];

      // Add image if available
      if (imageUrl) {
        messages[0].content.push({
          type: 'image_url',
          image_url: {
            url: imageUrl,
            detail: 'low' // Use low detail to save tokens
          }
        });
      }

      const response = await fetch(this.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini', // Using gpt-4o-mini for cost efficiency with vision
          messages: messages,
          max_tokens: 100,
          temperature: 0.3 // Lower temperature for more consistent categorization
        })
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('OpenAI API error:', error);
        return [];
      }

      const data = await response.json();
      const result = data.choices[0]?.message?.content?.trim() || '';

      console.log('Instagram Bookmark Sorter: OpenAI response:', result);

      // Parse the response to get category names
      const suggestedCategories = result
        .split(',')
        .map((name: string) => name.trim())
        .filter((name: string) => name && name !== 'Other');

      console.log('Instagram Bookmark Sorter: Suggested categories:', suggestedCategories);

      // Map category names back to IDs
      const categoryIds = categories
        .filter(cat => suggestedCategories.some((suggested: string) =>
          cat.name.toLowerCase() === suggested.toLowerCase()
        ))
        .map(cat => cat.id);

      console.log('Instagram Bookmark Sorter: Matched category IDs:', categoryIds);

      return categoryIds;

    } catch (error) {
      console.error('Error classifying post with OpenAI:', error);
      return [];
    }
  }

  /**
   * Classify multiple posts with rate limiting
   * @param posts Array of posts to classify
   * @param categories Available categories
   * @param onProgress Callback for progress updates
   * @returns Map of post IDs to category IDs
   */
  static async classifyBatch(
    posts: Array<{ id: string; imageUrl: string | null; caption: string | null }>,
    categories: Category[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<Map<string, string[]>> {
    const results = new Map<string, string[]>();
    const total = posts.length;

    // Process posts with rate limiting (1 per second to avoid hitting rate limits)
    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];

      if (post.imageUrl) {
        const categoryIds = await this.classifyPost(
          post.imageUrl,
          post.caption,
          categories
        );

        if (categoryIds.length > 0) {
          results.set(post.id, categoryIds);
        }
      }

      // Update progress
      if (onProgress) {
        onProgress(i + 1, total);
      }

      // Rate limiting: wait 1 second between requests
      if (i < posts.length - 1) {
        await this.delay(1000);
      }
    }

    return results;
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
