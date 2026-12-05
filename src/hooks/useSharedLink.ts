import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export interface SharedLinkRow {
  id: string;
  kickoff_id: string;
  token: string;
  ativo: boolean;
  criado_em: string;
  ultimo_acesso: string | null;
}

export function useSharedLink(kickoffId: string | undefined) {
  const [link, setLink] = useState<SharedLinkRow | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const buscar = useCallback(async () => {
    if (!kickoffId) {
      setLink(null);
      return;
    }
    setCarregando(true);
    setErro(null);
    const { data, error } = await supabase
      .from("shared_links")
      .select("*")
      .eq("kickoff_id", kickoffId)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) setErro(error.message);
    setLink((data ?? null) as SharedLinkRow | null);
    setCarregando(false);
  }, [kickoffId]);

  useEffect(() => {
    // buscar é assíncrona: o setState ocorre após o await, não no corpo do efeito.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    buscar();
  }, [buscar]);

  const gerar = useCallback(async (): Promise<SharedLinkRow | null> => {
    if (!kickoffId) return null;
    setCarregando(true);
    setErro(null);
    const { data, error } = await supabase
      .from("shared_links")
      .insert({ kickoff_id: kickoffId, ativo: true })
      .select("*")
      .single();
    setCarregando(false);
    if (error) {
      setErro(error.message);
      return null;
    }
    const row = data as SharedLinkRow;
    setLink(row);
    return row;
  }, [kickoffId]);

  const alternarAtivo = useCallback(async () => {
    if (!link) return;
    setCarregando(true);
    setErro(null);
    const { data, error } = await supabase
      .from("shared_links")
      .update({ ativo: !link.ativo })
      .eq("id", link.id)
      .select("*")
      .single();
    setCarregando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    setLink(data as SharedLinkRow);
  }, [link]);

  const revogarEGerarNovo = useCallback(async () => {
    if (!kickoffId) return null;
    setCarregando(true);
    setErro(null);
    if (link) {
      await supabase.from("shared_links").update({ ativo: false }).eq("id", link.id);
    }
    const { data, error } = await supabase
      .from("shared_links")
      .insert({ kickoff_id: kickoffId, ativo: true })
      .select("*")
      .single();
    setCarregando(false);
    if (error) {
      setErro(error.message);
      return null;
    }
    const row = data as SharedLinkRow;
    setLink(row);
    return row;
  }, [kickoffId, link]);

  return { link, carregando, erro, gerar, alternarAtivo, revogarEGerarNovo };
}
