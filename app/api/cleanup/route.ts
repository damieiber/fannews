import { NextResponse } from 'next/server';
import { purgeOldArticles } from '@/lib/supabaseService';

// This is the API route handler for the POST request
export async function POST(request: Request) {
  // 1. Security Check: Ensure the request is authorized
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    // 2. Define the age of articles to purge (e.g., 30 days)
    const daysOld = 30;
    
    // 3. Call the purge function
    const result = await purgeOldArticles(daysOld);
    
    // 4. Respond with success
    const count = result?.count ?? 0;
    return NextResponse.json({ 
      message: `Purge process completed successfully.`,
      deleted_count: count 
    });

  } catch (error) {
    // 5. Respond with an error if something goes wrong
    console.error('Failed to run purge process:', error);
    return NextResponse.json({ error: 'Failed to purge old articles.' }, { status: 500 });
  }
}
