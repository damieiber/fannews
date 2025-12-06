import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date'); // Format: "MM-DD"

    let query = supabase.from('efemerides').select('*');

    if (dateParam) {
      query = query.eq('date', dateParam);
    }

    // Sort by year descending by default
    query = query.order('year', { ascending: false });

    const { data: efemerides, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json({ efemerides });
  } catch (error) {
    console.error('Error loading efemerides:', error);
    return NextResponse.json({ error: 'Failed to load efemerides' }, { status: 500 });
  }
}
