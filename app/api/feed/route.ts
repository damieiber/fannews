import { NextResponse } from 'next/server';
import { buildMockFeed } from '@/lib/mockFeed';
import { generateEphemerisDetail } from '@/lib/aiService';
import type { FeedItem, EphemerisItem, PhotoOfDayItem } from '@/lib/types';

export async function GET() {
  try {
    console.log('🚀 Building feed with AI-powered content...');

    // Get mock feed items
    const mockItems = buildMockFeed();
    const feedItems: FeedItem[] = [];

    // Process each item and enhance with AI if it's an ephemeris
    for (const item of mockItems) {
      if (item.type === 'ephemeris') {
        console.log('🤖 Generating AI content for ephemeris:', item.title);
        try {
          // Generate AI-powered detail for ephemeris
          const aiDetail = await generateEphemerisDetail(item.title, '1996-06-26');

          const enhancedEphemeris: EphemerisItem = {
            ...item,
            detail: aiDetail,
          };
          feedItems.push(enhancedEphemeris);
        } catch (error) {
          console.error('Error generating AI content for ephemeris:', error);
          // Fallback to original item
          feedItems.push(item);
        }
      } else {
        // Add other items as-is
        feedItems.push(item);
      }
    }

    console.log(`✅ Feed built successfully with ${feedItems.length} items`);
    return NextResponse.json({ items: feedItems });
  } catch (error) {
    console.error('Error building feed:', error);

    // Fallback to mock data
    console.log('Falling back to mock data');
    return NextResponse.json({ items: buildMockFeed() });
  }
}
