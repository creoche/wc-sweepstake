// 48-team 2026 World Cup — pots based on Dec 2025 FIFA ranking projection.
// Pots are editable from the Setup screen. Hosts (USA/CAN/MEX) seeded in Pot 1.
export const DEFAULT_TEAMS = [
  // Pot 1 — Hosts + top seeds
  { name: 'United States', flag: '🇺🇸', pot: 1 },
  { name: 'Canada', flag: '🇨🇦', pot: 1 },
  { name: 'Mexico', flag: '🇲🇽', pot: 1 },
  { name: 'Spain', flag: '🇪🇸', pot: 1 },
  { name: 'Argentina', flag: '🇦🇷', pot: 1 },
  { name: 'France', flag: '🇫🇷', pot: 1 },
  { name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', pot: 1 },
  { name: 'Portugal', flag: '🇵🇹', pot: 1 },
  { name: 'Brazil', flag: '🇧🇷', pot: 1 },
  { name: 'Netherlands', flag: '🇳🇱', pot: 1 },
  { name: 'Belgium', flag: '🇧🇪', pot: 1 },
  { name: 'Germany', flag: '🇩🇪', pot: 1 },

  // Pot 2
  { name: 'Croatia', flag: '🇭🇷', pot: 2 },
  { name: 'Morocco', flag: '🇲🇦', pot: 2 },
  { name: 'Colombia', flag: '🇨🇴', pot: 2 },
  { name: 'Uruguay', flag: '🇺🇾', pot: 2 },
  { name: 'Switzerland', flag: '🇨🇭', pot: 2 },
  { name: 'Japan', flag: '🇯🇵', pot: 2 },
  { name: 'Senegal', flag: '🇸🇳', pot: 2 },
  { name: 'Iran', flag: '🇮🇷', pot: 2 },
  { name: 'South Korea', flag: '🇰🇷', pot: 2 },
  { name: 'Ecuador', flag: '🇪🇨', pot: 2 },
  { name: 'Austria', flag: '🇦🇹', pot: 2 },
  { name: 'Australia', flag: '🇦🇺', pot: 2 },

  // Pot 3
  { name: 'Sweden', flag: '🇸🇪', pot: 3 },
  { name: 'Norway', flag: '🇳🇴', pot: 3 },
  { name: 'Panama', flag: '🇵🇦', pot: 3 },
  { name: 'Egypt', flag: '🇪🇬', pot: 3 },
  { name: 'Algeria', flag: '🇩🇿', pot: 3 },
  { name: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', pot: 3 },
  { name: 'Paraguay', flag: '🇵🇾', pot: 3 },
  { name: 'Tunisia', flag: '🇹🇳', pot: 3 },
  { name: 'Côte d\'Ivoire', flag: '🇨🇮', pot: 3 },
  { name: 'Uzbekistan', flag: '🇺🇿', pot: 3 },
  { name: 'Qatar', flag: '🇶🇦', pot: 3 },
  { name: 'Saudi Arabia', flag: '🇸🇦', pot: 3 },

  // Pot 4
  { name: 'South Africa', flag: '🇿🇦', pot: 4 },
  { name: 'Jordan', flag: '🇯🇴', pot: 4 },
  { name: 'Cape Verde', flag: '🇨🇻', pot: 4 },
  { name: 'Ghana', flag: '🇬🇭', pot: 4 },
  { name: 'Curaçao', flag: '🇨🇼', pot: 4 },
  { name: 'Haiti', flag: '🇭🇹', pot: 4 },
  { name: 'New Zealand', flag: '🇳🇿', pot: 4 },
  { name: 'Czech Republic', flag: '🇨🇿', pot: 4 },
  { name: 'Bosnia and Herzegovina', flag: '🇧🇦', pot: 4 },
  { name: 'Türkiye', flag: '🇹🇷', pot: 4 },
  { name: 'Iraq', flag: '🇮🇶', pot: 4 },
  { name: 'DR Congo', flag: '🇨🇩', pot: 4 },
];

export const DEFAULT_SCORING = {
  groupWin: 1,
  groupDraw: 0.5,
  r32: 2,    // 48-team format has an extra knockout round
  r16: 3,
  qf: 5,
  sf: 8,
  final: 12,
  winner: 20,
};

export const STAGES = [
  { key: 'group', label: 'Group Stage' },
  { key: 'r32', label: 'Round of 32' },
  { key: 'r16', label: 'Round of 16' },
  { key: 'qf', label: 'Quarter Finals' },
  { key: 'sf', label: 'Semi Finals' },
  { key: 'final', label: 'Final' },
];
