import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mockSupabase } from "./mock/mockClient";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * MODO DEMO: sem variáveis de ambiente, o app roda com um banco em memória
 * (dados fictícios). Com as variáveis definidas, conecta ao Supabase real.
 */
export const MODO_DEMO = !supabaseUrl || !supabaseKey;

// O mock expõe só o subconjunto da API usado pelas telas; o cast mantém o
// restante do código tipado como o cliente real.
export const supabase = (
  MODO_DEMO
    ? (mockSupabase as unknown)
    : createClient(supabaseUrl!, supabaseKey!, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
) as SupabaseClient<any, "public", any>; // eslint-disable-line @typescript-eslint/no-explicit-any
