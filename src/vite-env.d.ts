/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** "off" desliga a telemetria (activity_log). Padrão: ligada. */
  readonly VITE_TELEMETRIA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
