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

  // If team not found, create it.
  const { data: newTeam, error: insertError } = await supabase
    .from('teams')
    .insert({ id: uuidv4(), key: teamKey })
    .select('id')
    .single();

  if (insertError) {
    console.error('Error inserting new team:', insertError);
    throw insertError;
  }

  return newTeam!.id;
}
