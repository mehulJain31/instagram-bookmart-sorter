import { NextRequest, NextResponse } from 'next/server';
import { classifyPost } from '@/lib/openai';
import { Category } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageUrl, caption, categories } = body as {
      imageUrl: string;
      caption: string | null;
      categories: Category[];
    };

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Image URL is required' },
        { status: 400 }
      );
    }

    if (!categories || categories.length === 0) {
      return NextResponse.json(
        { error: 'Categories are required' },
        { status: 400 }
      );
    }

    console.log('Classifying post with:', { imageUrl, caption });

    const categoryIds = await classifyPost(imageUrl, caption, categories);

    console.log('Classification result:', categoryIds);

    return NextResponse.json({
      categories: categoryIds,
      imageUrl,
      caption,
    });
  } catch (error) {
    console.error('Classification error:', error);
    return NextResponse.json(
      {
        error: 'Failed to classify post',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
