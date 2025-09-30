import { NextResponse } from 'next/server';
import { generateEphemerisDetail } from '@/lib/aiService';
import { supabase, getOrCreateTeamId } from '@/lib/supabaseService';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  try {
    // For MVP, we'll simulate fetching a potential ephemeris event for River Plate
    // In a real scenario, this would come from a curated list or a scraper.
    const today = new Date();
    const day = today.getDate();
    const month = today.getMonth() + 1; // Months are 0-indexed
    const year = today.getFullYear();

    // Example mock ephemeris event for River Plate (replace with real data source)
    // This is a placeholder. A real system would have a database of historical events.
    const mockEphemerisEvents = [
      { title: 'Nacimiento de Ángel Labruna', eventDate: new Date(year, 8, 28).toISOString().split('T')[0], importance: 10 }, // Sept 28
      { title: 'Aniversario de la Copa Libertadores 1986', eventDate: new Date(year, 9, 29).toISOString().split('T')[0], importance: 9 }, // Oct 29
      { title: 'Fundación del Club Atlético River Plate', eventDate: new Date(year, 4, 25).toISOString().split('T')[0], importance: 10 }, // May 25
    ];

    const currentDayEvents = mockEphemerisEvents.filter(event => {
      const eventMonth = new Date(event.eventDate).getMonth() + 1;
      const eventDay = new Date(event.eventDate).getDate();
      return eventMonth === month && eventDay === day;
    });

    if (currentDayEvents.length === 0) {
      return NextResponse.json({ message: 'No ephemeris events for today.' });
    }

    // For simplicity, pick the first event or the most important one if multiple
    const selectedEvent = currentDayEvents.sort((a, b) => b.importance - a.importance)[0];

    const teamId = await getOrCreateTeamId('river-plate');

    // Check if ephemeris for today already exists for this team
    const { data: existingEphemeris, error: fetchError } = await supabase
      .from('ephemerides')
      .select('id')
      .eq('team_id', teamId)
      .eq('event_date', selectedEvent.eventDate)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 means no rows found
      console.error('Error checking for existing ephemeris:', fetchError);
      throw fetchError;
    }

    if (existingEphemeris) {
      return NextResponse.json({ message: 'Ephemeris for today already generated.' });
    }

    const ephemerisDetail = await generateEphemerisDetail(selectedEvent.title, selectedEvent.eventDate);

    const { data, error: insertError } = await supabase
      .from('ephemerides')
      .insert({
        id: uuidv4(),
        team_id: teamId,
        title: selectedEvent.title, // Assuming title is part of ephemerides table
        content: ephemerisDetail,
        event_date: selectedEvent.eventDate,
        importance: selectedEvent.importance,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting ephemeris:', insertError);
      throw insertError;
    }

    return NextResponse.json({ message: 'Ephemeris generated and stored successfully', ephemeris: data });

  } catch (error) {
    console.error('Ephemeris generation failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ message: 'Ephemeris generation failed', error: errorMessage }, { status: 500 });
  }
}
