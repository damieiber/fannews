import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

interface Efemeride {
  date: string; // "MM-DD"
  year: number;
  title: string;
  description: string;
  type: 'match' | 'birth' | 'title' | 'generic';
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date'); // Format: "MM-DD"

    const filePath = path.join(process.cwd(), 'public', 'efemerides.json');
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const allEfemerides: Efemeride[] = JSON.parse(fileContent);

    // If date is provided, filter by that date
    if (dateParam) {
      const filtered = allEfemerides.filter((e) => e.date === dateParam);
      return NextResponse.json({ efemerides: filtered });
    }

    // Otherwise return all
    return NextResponse.json({ efemerides: allEfemerides });
  } catch (error) {
    console.error('Error loading efemerides:', error);
    return NextResponse.json({ error: 'Failed to load efemerides' }, { status: 500 });
  }
}
