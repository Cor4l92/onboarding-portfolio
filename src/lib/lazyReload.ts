// Detecta falha ao baixar um chunk carregado via import() dinâmico
// (ex.: jspdf/docx após um deploy que invalidou o hash do arquivo).
// Nesses casos o reload resolve, pois busca a versão nova do módulo.
export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    /dynamically imported module/i.test(msg) ||
    /Failed to fetch/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /ChunkLoadError/i.test(msg)
  );
}

// Recarrega a página uma única vez ao detectar erro de chunk, evitando loop.
// Retorna true se disparou o reload (o chamador não deve mostrar erro nesse caso).
export function reloadOnChunkError(err: unknown): boolean {
  if (!isChunkLoadError(err)) return false;
  const KEY = "chunk-reload-ts";
  const last = Number(sessionStorage.getItem(KEY) || "0");
  // Só recarrega se o último reload foi há mais de 10s (evita loop infinito).
  if (Date.now() - last > 10_000) {
    sessionStorage.setItem(KEY, String(Date.now()));
    window.location.reload();
    return true;
  }
  return false;
}
