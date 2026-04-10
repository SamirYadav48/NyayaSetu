import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'YOUR_URL'
const supabaseAnonKey = 'YOUR_ANON_KEY'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)