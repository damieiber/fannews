import fs from 'fs';
import path from 'path';
import { supabase } from '../lib/supabaseService';
import { Efemeride } from '../lib/types';

async function seedEfemerides() {
  const jsonPath = path.join(process.cwd(), 'public', 'efemerides.json');
  
  if (!fs.existsSync(jsonPath)) {
    console.error(`❌ File not found at ${jsonPath}`);
    process.exit(1);
  }

  const fileContent = fs.readFileSync(jsonPath, 'utf-8');
  const efemerides: Efemeride[] = JSON.parse(fileContent);
  const BATCH_SIZE = 100;
  for (let i = 0; i < efemerides.length; i += BATCH_SIZE) {
    const batch = efemerides.slice(i, i + BATCH_SIZE);
    
    const { error } = await supabase
      .from('efemerides')
      .insert(batch);

    if (error) {
      console.error(`❌ Error inserting batch ${i / BATCH_SIZE + 1}:`, error);
    }
  }
}

seedEfemerides().catch(err => {
  console.error('❌ Unexpected error:', err);
  process.exit(1);
});
