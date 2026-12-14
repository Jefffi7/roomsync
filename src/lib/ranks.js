export const RANKS = [
  { min: 0, name: 'Dust Bunny', emoji: '🐇' },
  { min: 100, name: 'Tidy Rookie', emoji: '🧹' },
  { min: 300, name: 'Clutter Buster', emoji: '🧺' },
  { min: 700, name: 'Order Keeper', emoji: '📦' },
  { min: 1500, name: 'Clean Machine', emoji: '✨' },
  { min: 3000, name: 'Room Legend', emoji: '👑' },
];

export function rankFor(score = 0) {
  let i = 0;
  while (i + 1 < RANKS.length && score >= RANKS[i + 1].min) i++;
  const rank = RANKS[i];
  const next = RANKS[i + 1] || null;
  const progress = next ? (score - rank.min) / (next.min - rank.min) : 1;
  return { ...rank, level: i + 1, next, progress };
}
