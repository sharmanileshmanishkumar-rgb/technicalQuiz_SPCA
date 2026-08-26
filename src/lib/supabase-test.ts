import { supabase } from './supabase';

export async function testSupabaseConnection() {
  console.log('Testing Supabase connection...');

  const { data, error } = await supabase
    .from('quizzes')
    .select('id, name, room_code, max_participants')
    .limit(1);

  if (error) {
    console.error('SUPABASE TEST ERROR');
    console.error('Code:', error.code);
    console.error('Message:', error.message);
    console.error('Details:', error.details);
    console.error('Hint:', error.hint);
    return;
  }

  console.log('SUPABASE TEST SUCCESS');
  console.log('Quiz:', data);
}
