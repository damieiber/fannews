import { NextResponse } from 'next/server';
import { getQuarantinedSources, reactivateSource } from '@/lib/supabaseService';

const HEALTH_CHECK_TIMEOUT = 10000; // 10 seconds

/**
 * Performs a lightweight health check on a given URL.
 * @param url The URL to check.
 * @returns A promise that resolves to true if the check is successful, false otherwise.
 */
async function isSourceHealthy(url: string): Promise<boolean> {
  try {
    // We use a HEAD request for efficiency as we don't need the body.
    // A timeout is crucial to prevent the process from hanging on unresponsive sites.
    const response = await fetch(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(HEALTH_CHECK_TIMEOUT),
    });
    return response.ok; // True for 2xx status codes
  } catch (error) {
    if (error instanceof Error) {
      console.warn(`  - Health check failed for ${url}: ${error.message}`);
    }
    return false;
  }
}

/**
 * Fetches all quarantined sources and attempts to reactivate them if they are healthy.
 */
async function runQuarantineCheck() {
  console.log('🩺 Starting quarantine check process...');

  const quarantinedSources = await getQuarantinedSources();

  if (quarantinedSources.length === 0) {
    console.log('  No quarantined sources found. Exiting.');
    return;
  }

  console.log(`  Found ${quarantinedSources.length} quarantined source(s). Checking their health...`);

  const results = await Promise.allSettled(
    quarantinedSources.map(async (source) => {
      const isHealthy = await isSourceHealthy(source.url);
      if (isHealthy) {
        console.log(`  ✅ Source "${source.name}" is back online. Reactivating...`);
        await reactivateSource(source.id);
        return { source: source.name, status: 'Reactivated' };
      } else {
        console.log(`  ❌ Source "${source.name}" is still offline.`);
        return { source: source.name, status: 'Still Quarantined' };
      }
    })
  );

  console.log('🏁 Quarantine check process finished.');
  console.log('  Summary:', results.map(r => r.status === 'fulfilled' ? r.value : { status: 'Failed' }));
}

// The API route handler
export async function POST(request: Request) {
  // 1. Security Check
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  // 2. Run the health check process (fire-and-forget)
  try {
    runQuarantineCheck();
    return NextResponse.json({ message: 'Quarantine check process started successfully.' });
  } catch (error) {
    console.error('Failed to start quarantine check process:', error);
    return NextResponse.json({ error: 'Failed to start quarantine check process.' }, { status: 500 });
  }
}
