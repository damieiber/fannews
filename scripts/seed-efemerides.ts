import fs from 'fs';
import path from 'path';
import { supabase } from '../lib/supabaseService';
import { Efemeride } from '../lib/types';

async function seedEfemerides() {
  console.log('🌱 Starting seeding of Efemerides...');

  const jsonPath = path.join(process.cwd(), 'public', 'efemerides.json');
  
  if (!fs.existsSync(jsonPath)) {
    console.error(`❌ File not found at ${jsonPath}`);
    process.exit(1);
  }

  const fileContent = fs.readFileSync(jsonPath, 'utf-8');
  const efemerides: Efemeride[] = JSON.parse(fileContent);

  console.log(`Found ${efemerides.length} efemerides to insert.`);

  // Insert in batches to avoid hitting limits
  const BATCH_SIZE = 100;
  for (let i = 0; i < efemerides.length; i += BATCH_SIZE) {
    const batch = efemerides.slice(i, i + BATCH_SIZE);
    
    // We need to remove any extra properties if they exist in JSON but not in DB schema,
    // but here we assume strict match or Supabase ignores extras (it usually errors on extras).
    // The JSON matches the interface which matches the DB schema (mostly).
    // DB has 'id' (generated) and 'created_at' (generated).
    // JSON has 'date', 'year', 'title', 'description', 'type'.
    
    const { error } = await supabase
      .from('efemerides')
      .insert(batch);

    if (error) {
      console.error(`❌ Error inserting batch ${i / BATCH_SIZE + 1}:`, error);
    } else {
      console.log(`✅ Batch ${i / BATCH_SIZE + 1} inserted successfully.`);
    }
  }

  console.log('🏁 Seeding complete.');
}

seedEfemerides().catch(err => {
  console.error('❌ Unexpected error:', err);
  process.exit(1);
});
