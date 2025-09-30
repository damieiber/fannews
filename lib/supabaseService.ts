import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL or Anon Key is not set.');
}

export const supabase = createClient(supabaseUrl!, supabaseAnonKey!); // Non-null assertion as we check above

export async function getOrCreateTeamId(teamKey: string): Promise<string> {
  // First, try to get the team_id
  const { data: team, error: selectError } = await supabase
    .from('teams')
    .select('id')
    .eq('key', teamKey)
    .single();

  if (team) {
    return team.id;
  }

  if (selectError && selectError.code !== 'PGRST116') { // PGRST116 means no rows found
    console.error('Error fetching team:', selectError);
    throw selectError;
  }

  // If team not found, create it. For MVP, we assume 'soccer' sport exists.
  // In a more robust system, we'd also get or create the sport_id.
  const { data: sport, error: sportError } = await supabase
    .from('sports')
    .select('id')
    .eq('key', 'soccer') // Assuming 'soccer' is the default sport for River Plate
    .single();

  let sportId: string;
  if (sport) {
    sportId = sport.id;
  } else if (sportError && sportError.code !== 'PGRST116') {
    console.error('Error fetching sport:', sportError);
    throw sportError;
  } else {
    // If 'soccer' sport doesn't exist, create it
    const { data: newSport, error: insertSportError } = await supabase
      .from('sports')
      .insert({ id: uuidv4(), key: 'soccer' })
      .select('id')
      .single();

    if (insertSportError) {
      console.error('Error inserting new sport:', insertSportError);
      throw insertSportError;
    }
    sportId = newSport!.id;
  }

  const { data: newTeam, error: insertError } = await supabase
    .from('teams')
    .insert({ id: uuidv4(), key: teamKey, sport_id: sportId })
    .select('id')
    .single();

  if (insertError) {
    console.error('Error inserting new team:', insertError);
    throw insertError;
  }

  return newTeam!.id;
}
