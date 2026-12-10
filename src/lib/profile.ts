// Hook that loads the logged-in user's username, tier and RP.

import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export type Profile = { username: string; tier: number; rp: number };

export function useProfile() {
  const { session } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!session) return;
    supabase
      .from("profiles")
      .select("username, tier, rp")
      .eq("id", session.user.id)
      .single<Profile>()
      .then(({ data }) => setProfile(data));
  }, [session]);

  return profile;
}
