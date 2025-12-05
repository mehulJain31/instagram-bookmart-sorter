'use client';

import { useState } from 'react';
import { Category } from '@/types';

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Recipes', color: '#FF6B6B', icon: '🍳', description: 'Food and cooking posts' },
  { id: '2', name: 'Clothing', color: '#4ECDC4', icon: '👕', description: 'Fashion and clothing items' },
  { id: '3', name: 'Travel', color: '#45B7D1', icon: '✈️', description: 'Travel destinations and experiences' },
  { id: '4', name: 'Motivation', color: '#96CEB4', icon: '💪', description: 'Motivational quotes and content' },
  { id: '5', name: 'DIY', color: '#FFEAA7', icon: '🔨', description: 'DIY projects and crafts' },
];

export default function Home() {
  const [imageUrl, setImageUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string[]>([]);
  const [error, setError] = useState('');

  const handleClassify = async () => {
    if (!imageUrl) {
      setError('Please enter an image URL');
      return;
    }

    setLoading(true);
    setError('');
    setResult([]);

    try {
      const response = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl,
          caption,
          categories: DEFAULT_CATEGORIES,
        }),
      });

      if (!response.ok) {
        throw new Error('Classification failed');
      }

      const data = await response.json();
      setResult(data.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            📁 Instagram Bookmark Sorter
          </h1>
          <p className="text-gray-600">
            AI-powered post classification using GPT-4 Vision
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-6">Test Classification</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Image URL
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Caption (optional)
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Post caption..."
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            <button
              onClick={handleClassify}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? 'Classifying...' : 'Classify Post'}
            </button>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
              {error}
            </div>
          )}

          {result.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3">Suggested Categories:</h3>
              <div className="flex flex-wrap gap-2">
                {result.map((categoryId) => {
                  const category = DEFAULT_CATEGORIES.find((c) => c.id === categoryId);
                  return category ? (
                    <span
                      key={categoryId}
                      className="px-4 py-2 rounded-full text-white font-medium"
                      style={{ backgroundColor: category.color }}
                    >
                      {category.icon} {category.name}
                    </span>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold mb-4">Available Categories</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEFAULT_CATEGORIES.map((category) => (
              <div
                key={category.id}
                className="p-4 rounded-lg border-2 border-gray-200 hover:border-purple-400 transition-colors"
              >
                <div className="text-2xl mb-2">{category.icon}</div>
                <div className="font-semibold text-gray-900">{category.name}</div>
                <div className="text-sm text-gray-600">{category.description}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>
            <strong>Tip:</strong> Right-click any Instagram image and "Copy Image Address" to get the URL
          </p>
        </div>
      </div>
    </div>
  );
}
