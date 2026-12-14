export const RANK_TIERS = [
  {
    id: 'bronze',
    name: 'Bronze Tidier',
    minXp: 0,
    badgeBg: 'bg-[#EFE4D8]',
    badgeText: 'text-[#7B4F2C]',
    badgeBorder: 'border-[#D4B89B]',
    accentHex: '#B67B4C',
  },
  {
    id: 'silver',
    name: 'Silver Organizer',
    minXp: 250,
    badgeBg: 'bg-[#EAECEF]',
    badgeText: 'text-[#4B5563]',
    badgeBorder: 'border-[#C6CBD2]',
    accentHex: '#7D8794',
  },
  {
    id: 'gold',
    name: 'Gold Harmonizer',
    minXp: 600,
    badgeBg: 'bg-[#F8ECCB]',
    badgeText: 'text-[#876214]',
    badgeBorder: 'border-[#E6C46A]',
    accentHex: '#D4A843',
  },
  {
    id: 'platinum',
    name: 'Platinum Sanctuary',
    minXp: 1100,
    badgeBg: 'bg-[#DCE7DC]',
    badgeText: 'text-[#3B6244]',
    badgeBorder: 'border-[#8FB596]',
    accentHex: '#5E8367',
  },
  {
    id: 'diamond',
    name: 'Diamond RoomSync',
    minXp: 1800,
    badgeBg: 'bg-[#E4EDF7]',
    badgeText: 'text-[#2E547A]',
    badgeBorder: 'border-[#9AC0E6]',
    accentHex: '#4A82B8',
  },
];

export const SEEDED_COMMUNITY_PLAYERS = [
  {
    id: 'npc_maya',
    name: 'Maya Lin',
    xp: 1420,
    verifiedTasks: 15,
    bestStreak: 6,
    avgConfidence: 94,
    environmentName: 'Computer Lab',
    lastGrade: 'S',
    isCommunity: true,
  },
  {
    id: 'npc_julian',
    name: 'Julian Vance',
    xp: 980,
    verifiedTasks: 11,
    bestStreak: 5,
    avgConfidence: 91,
    environmentName: 'Study & Home Office',
    lastGrade: 'A',
    isCommunity: true,
  },
  {
    id: 'npc_sora',
    name: 'Sora Takahashi',
    xp: 670,
    verifiedTasks: 8,
    bestStreak: 4,
    avgConfidence: 89,
    environmentName: 'Computer Lab',
    lastGrade: 'A',
    isCommunity: true,
  },
  {
    id: 'npc_leo',
    name: 'Leo Mercer',
    xp: 410,
    verifiedTasks: 5,
    bestStreak: 3,
    avgConfidence: 86,
    environmentName: 'Bedroom',
    lastGrade: 'B',
    isCommunity: true,
  },
  {
    id: 'npc_elena',
    name: 'Elena Cruz',
    xp: 220,
    verifiedTasks: 3,
    bestStreak: 2,
    avgConfidence: 84,
    environmentName: 'Kitchen & Lounge',
    lastGrade: 'B',
    isCommunity: true,
  },
  {
    id: 'npc_noah',
    name: 'Noah Patel',
    xp: 95,
    verifiedTasks: 1,
    bestStreak: 1,
    avgConfidence: 81,
    environmentName: 'Bedroom',
    lastGrade: 'B',
    isCommunity: true,
  },
];

export function getRankForXp(xp = 0) {
  let current = RANK_TIERS[0];
  let next = RANK_TIERS[1] ?? null;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (xp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] ?? null;
    }
  }

  const progressToNext = next
    ? Math.min(
        100,
        Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100)
      )
    : 100;

  return {
    current,
    next,
    xpToNext: next ? Math.max(0, next.minXp - xp) : 0,
    progressToNext,
  };
}

export function buildRankedLeaderboard(localUsers, activeUserId) {
  const combined = [
    ...localUsers.map((u) => ({
      ...u,
      environmentName: u.roomProfile?.environmentName || 'Unscanned Space',
      isCurrentUser: u.id === activeUserId,
      isCommunity: false,
    })),
    ...SEEDED_COMMUNITY_PLAYERS.map((p) => ({
      ...p,
      isCurrentUser: false,
    })),
  ];

  combined.sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    return b.verifiedTasks - a.verifiedTasks;
  });

  return combined.map((entry, idx) => ({
    ...entry,
    position: idx + 1,
    rankInfo: getRankForXp(entry.xp),
  }));
}
