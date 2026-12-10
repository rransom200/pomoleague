// Auth context and useAuth() hook. Kept apart from AuthProvider because a .tsx
// file should only export components (React Fast Refresh lint rule).

import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";

export const AuthContext = createContext<{
  session: Session | null;
  loading: boolean;
}>({
  session: null,
  loading: true,
});

export const useAuth = () => useContext(AuthContext);
