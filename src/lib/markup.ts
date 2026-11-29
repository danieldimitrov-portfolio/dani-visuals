export const INLINE_EMPHASIS = /(\*\*(?!\s)[^*\n]+(?<!\s)\*\*|\*(?![\s*])[^*\n]+(?<!\s)\*)/g;

export function stripUnmatchedEmphasis(text: string): string {
  return text.replace(/(^|[\s(])\*(?=[\p{L}\p{N}])|(?<=[\p{L}\p{N}])\*(?=$|[\s.,;:!?)])/gu, "$1");
}

/**
 * Strip <RichText> markup (**accent**, *bright*) back to plain text.
 * Use for any context that must be plain — SEO/meta descriptions, alt text,
 * social share cards — where the raw ** / * markers would otherwise leak.
 */
export function stripMarkup(text: string): string {
  return text
    .split(INLINE_EMPHASIS)
    .map((part, index) => {
      if (index % 2 === 0) return stripUnmatchedEmphasis(part);
      const size = part.startsWith("**") ? 2 : 1;
      return part.slice(size, -size);
    })
    .join("");
}
