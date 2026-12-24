/**
 * Reciprocal Rank Fusion (RRF): merges ranked lists whose scores can't be compared (cosine
 * similarity 0..1 vs. BM25, unbounded) by using only each item's rank in each list:
 *
 *   rrf(item) = Σ over lists  weight / (k + rank)        (rank starts at 1)
 *
 * An item ranked high in both lists beats one ranked first in only one. k (60 in the original
 * paper) damps the gap between the top ranks; the weights tilt the fusion toward one list.
 */
export interface RankedList<T> {
  name: string;
  weight: number;
  items: T[]; // best first
}

export interface FusedItem<T> {
  item: T;
  score: number;
  // Per list: rank (1-based) and that list's contribution to the score; absent if not in it.
  ranks: Record<string, { rank: number; contribution: number }>;
}

export const RRF_K = 60;

export const reciprocalRankFusion = <T>(
  lists: RankedList<T>[],
  keyOf: (item: T) => string,
  k: number = RRF_K
): FusedItem<T>[] => {
  const fused = new Map<string, FusedItem<T>>();
  for (const { name, weight, items } of lists) {
    items.forEach((item, index) => {
      const key = keyOf(item);
      const contribution = weight / (k + index + 1);
      const entry = fused.get(key) ?? { item, score: 0, ranks: {} };
      if (entry.ranks[name]) return; // duplicate within one list: keep the best rank
      entry.score += contribution;
      entry.ranks[name] = { rank: index + 1, contribution };
      fused.set(key, entry);
    });
  }
  // Stable: ties keep first-seen order (the first list's order wins).
  return [...fused.values()].sort((a, b) => b.score - a.score);
};
