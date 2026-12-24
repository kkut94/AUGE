/**
 * Deterministic SAMPLE usage generator. Same package name → same numbers,
 * so screenshots and tests are stable. Replaced by real UsageStats data in Phase 5.
 */

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small seeded PRNG (mulberry32). */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Evening-heavy shape of typical leisure-app usage. */
const hourWeights = [1, 0.4, 0.2, 0.1, 0.1, 0.2, 0.6, 1.2, 1.4, 1, 0.9, 1, 1.5, 1.3, 1, 1, 1.2, 1.6, 2, 2.4, 2.8, 3, 2.6, 1.8];

export type SampleUsage = {
  /** Fraction of the daily budget used "today". */
  todayFraction: number;
  /** 24 values summing to 1: share of today's usage per hour. */
  hourShare: number[];
  /** 30 daily totals as fractions of budget, oldest first, ending yesterday. */
  dailyFractions: number[];
};

export function sampleUsageFor(packageName: string): SampleUsage {
  const rand = rng(hash(packageName));
  // Spread apps across states: some on track, some approaching, some over.
  const todayFraction = [0.35, 0.55, 0.72, 0.88, 1.0][hash(packageName) % 5]!;
  const raw = hourWeights.map((w) => w * (0.6 + rand() * 0.8));
  const total = raw.reduce((a, b) => a + b, 0);
  const hourShare = raw.map((v) => v / total);
  const dailyFractions = Array.from({ length: 30 }, (_, i) => {
    const trend = 1.15 - (i / 29) * 0.35; // gently improving over the month
    return Math.max(0.1, Math.min(1.4, trend * (0.55 + rand() * 0.6)));
  });
  return { todayFraction, hourShare, dailyFractions };
}
