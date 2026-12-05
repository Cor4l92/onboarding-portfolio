// Remove caracteres invisíveis e normaliza espaços não-padrão que aparecem
// ao colar texto de Word/Outlook/Google Docs/PDF. Também desfaz "letter-spacing"
// quando o texto colado tem NBSP entre cada letra (artefato comum).

// Zero-width: ZWSP, ZWNJ, ZWJ, BOM, marcas direcionais. Removemos completamente.
const ZERO_WIDTH = new RegExp(
  "[\\u200B-\\u200D\\u2060\\uFEFF\\u202A-\\u202E\\u2066-\\u2069]",
  "g",
);

// Espaços Unicode "invisíveis" (NÃO inclui o espaço normal U+0020).
// NBSP, en/em-space, thin/hair, NNBSP, MMSP, ideographic, etc.
const NBSP_LIKE_SRC =
  "[\\u00A0\\u1680\\u2000-\\u200A\\u202F\\u205F\\u3000]";
const NBSP_LIKE = new RegExp(NBSP_LIKE_SRC, "g");

// Detecta letra + NBSP-like + letra (1+ pares, mínimo 2 letras).
// Como NBSP-like NÃO inclui espaço normal, só pega artefatos de letter-spacing.
// Palavras curtas como "do", "da", "de" com NBSP entre letras também são corrigidas.
const LETTER_SPACED = new RegExp(
  `(?:[\\p{L}\\p{N}]${NBSP_LIKE_SRC})+[\\p{L}\\p{N}]`,
  "gu",
);

export function sanitizeTexto(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .normalize("NFC")
    .replace(ZERO_WIDTH, "")
    .replace(LETTER_SPACED, (m) => m.replace(NBSP_LIKE, ""))
    .replace(NBSP_LIKE, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ");
}
