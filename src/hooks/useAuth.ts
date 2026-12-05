import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export interface Profile {
  id: string;
  email: string;
  role: "admin" | "member";
  allowed_pages: string[];
  avatar_url: string | null;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function fetchProfile(userId: string) {
    const { data } = await supabase
      .from("profiles")
      .select("id, email, role, allowed_pages, avatar_url")
      .eq("id", userId)
      .single();
    if (data) setProfile(data as Profile);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) {
        fetchProfile(data.session.user.id).finally(() => setCarregando(false));
      } else {
        setCarregando(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_evt, sess) => {
      setSession(sess);
      if (sess) {
        fetchProfile(sess.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  function canAccess(page: string): boolean {
    if (!profile) return false;
    if (profile.role === "admin") return true;
    return profile.allowed_pages.includes(page);
  }

  async function refreshProfile() {
    if (session) await fetchProfile(session.user.id);
  }

  // Só o admin pode publicar novidades e gerenciar feedbacks recebidos.
  const podeGerenciar = profile?.role === "admin";

  return { session, profile, carregando, canAccess, podeGerenciar, refreshProfile };
}
