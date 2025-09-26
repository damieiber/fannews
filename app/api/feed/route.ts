import { NextResponse } from 'next/server';
import { buildMockFeed } from '@/lib/mockFeed';

export async function GET() {
  return NextResponse.json({ items: buildMockFeed() });
}
