import { createClient } from '@supabase/supabase-js'

// Açarlar .env.local-dadır (git-ə düşmür). anon açar brauzerdə görünür, bu normaldir;
// məlumatı RLS siyasətləri qoruyur. service_role açarı bura heç vaxt qoyulmur.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
