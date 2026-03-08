/**
 * Levenshtein distance for fuzzy city/string matching. Capped for performance.
 */

export function levenshtein(a: string, b: string): number {
  const sa = (a || "").trim().toLowerCase();
  const sb = (b || "").trim().toLowerCase();
  if (sa === sb) return 0;
  if (sa.length === 0) return sb.length;
  if (sb.length === 0) return sa.length;

  const lenA = sa.length;
  const lenB = sb.length;
  const maxLen = 50;
  if (lenA > maxLen || lenB > maxLen) return Math.abs(lenA - lenB);

  const row: number[] = Array.from({ length: lenB + 1 }, (_, i) => i);
  for (let i = 1; i <= lenA; i++) {
    let prev = i;
    for (let j = 1; j <= lenB; j++) {
      const cost = sa[i - 1] === sb[j - 1] ? 0 : 1;
      const next = Math.min(prev + 1, row[j] + 1, row[j - 1] + cost);
      row[j - 1] = prev;
      prev = next;
    }
    row[lenB] = prev;
  }
  return row[lenB];
}

/** Normalized similarity 0–1 (1 = identical). */
export function similarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const d = levenshtein(a, b);
  const maxLen = Math.max(a.length, b.length);
  return 1 - d / maxLen;
}

/**
 * Find best match from candidates (e.g. city names). Limit comparisons for performance.
 */
export function bestMatch(
  value: string,
  candidates: string[],
  limit = 20
): { match: string; similarity: number } | null {
  const v = (value || "").trim();
  if (!v || candidates.length === 0) return null;
  const toCheck = candidates.slice(0, limit);
  let best: { match: string; similarity: number } | null = null;
  for (const c of toCheck) {
    const sim = similarity(v, c);
    if (sim > 0.5 && (!best || sim > best.similarity)) {
      best = { match: c, similarity: sim };
    }
  }
  return best;
}
