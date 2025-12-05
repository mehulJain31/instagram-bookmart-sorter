import { Category } from '@/types';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function classifyPost(
  imageUrl: string,
  caption: string | null,
  categories: Category[]
): Promise<string[]> {
  try {
    const categoryDescriptions = categories
      .map(cat => `- ${cat.name} (${cat.icon}): ${cat.description || 'General category'}`)
      .join('\n');

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `You are helping categorize Instagram saved posts.

Available categories:
${categoryDescriptions}

Post caption: "${caption || 'No caption'}"

Based on the image and caption, which categories best fit this post?
Return ONLY the category names that match, as a comma-separated list.
If none match well, return "Other".`,
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'low',
              },
            },
          ],
        },
      ],
      max_tokens: 100,
      temperature: 0.3,
    });

    const result = response.choices[0]?.message?.content?.trim() || '';
    console.log('OpenAI response:', result);

    // Parse the response to get category names
    const suggestedCategories = result
      .split(',')
      .map(name => name.trim())
      .filter(name => name && name !== 'Other');

    console.log('Suggested categories:', suggestedCategories);

    // Map category names back to IDs
    const categoryIds = categories
      .filter(cat =>
        suggestedCategories.some(
          suggested => cat.name.toLowerCase() === suggested.toLowerCase()
        )
      )
      .map(cat => cat.id);

    console.log('Matched category IDs:', categoryIds);

    return categoryIds;
  } catch (error) {
    console.error('Error classifying post with OpenAI:', error);
    return [];
  }
}

export async function classifyBatch(
  posts: Array<{ id: string; imageUrl: string; caption: string | null }>,
  categories: Category[],
  onProgress?: (completed: number, total: number) => void
): Promise<Map<string, string[]>> {
  const results = new Map<string, string[]>();
  const total = posts.length;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];

    const categoryIds = await classifyPost(post.imageUrl, post.caption, categories);

    if (categoryIds.length > 0) {
      results.set(post.id, categoryIds);
    }

    if (onProgress) {
      onProgress(i + 1, total);
    }

    // Rate limiting: wait 1 second between requests
    if (i < posts.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return results;
}
