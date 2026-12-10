// The app's single Supabase client. The URL and anon key come from .env.
// The anon key is public by design; row level security protects the data.

import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);
