/**
 * SUPABASE INTEGRATION GUIDE FOR ZAMZAM UNIVERSITY STUDENT EVALUATION SYSTEM
 * 
 * To connect your own Supabase database, follow these steps:
 * 
 * 1. Install the Supabase JS client in your project:
 *    npm i @supabase/supabase-js
 * 
 * 2. Add your Supabase credentials to your `.env` file (and register in `.env.example`):
 *    SUPABASE_URL="https://your-project-id.supabase.co"
 *    SUPABASE_ANON_KEY="your-anon-key-here"
 * 
 * 3. Create a Supabase Client:
 *    Uncomment and use the client template below inside `/src/server/db.ts` (or create a dedicated file).
 * 
 * 4. Update the methods in `/src/server/db.ts` to query Supabase tables instead of the local JSON file.
 */

/*
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials are missing. Falling back to default mock file database.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// EXAMPLE OF CONVERTING A METHOD (e.g., getEvaluations) to Supabase:
//
// public async getEvaluations(includeDeleted = false): Promise<StudentEvaluation[]> {
//   const { data, error } = await supabase
//     .from('evaluations')
//     .select('*')
//     .eq('is_deleted', includeDeleted)
//     .order('created_at', { ascending: false });
//
//   if (error) {
//     console.error('Error fetching evaluations from Supabase:', error);
//     throw error;
//   }
//   return data;
// }
*/
