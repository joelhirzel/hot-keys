export type TextSet = "cyber" | "pangram" | "zen";
export type BotSkill = "casual" | "ranked" | "demon";

export const TEXTS: Record<TextSet, string[]> = {
  cyber: [
    "The grid hums beneath your fingers and every keystroke buys you distance from the fire. The fuse never sleeps, never stumbles, never forgives. Stay sharp, stay fast, and let the burn chase someone slower tonight.",
    "Neon rain slides down the arcade glass while four cursors race a single flame. Speed is a habit, accuracy is a weapon, and hesitation is how good typists become smoke on the leaderboard.",
    "Somewhere in the machine a spark is counting down. You cannot argue with it, you cannot pause it, you can only outrun it one clean character at a time until the last key falls silent.",
  ],
  pangram: [
    "The quick brown fox jumps over the lazy dog while a wizard quickly jinxed the gnomes before they vaporized. Pack my box with five dozen liquor jugs and watch the flame chase every idle hand across the keys.",
    "Sphinx of black quartz, judge my vow: jackdaws love my big sphinx of quartz, and the five boxing wizards jump quickly whenever a flame begins to crawl along the bottom of the page.",
  ],
  zen: [
    "Breathe in, place your hands, and let the words arrive one at a time. There is no rush inside a clean rhythm; the fire only catches those who look back at their mistakes instead of the next letter.",
    "A steady pace beats a frantic sprint. Read one word ahead, strike each key once, and the burning line will stay behind you like a sunset you never need to watch.",
  ],
};

export const BOT_RANGES: Record<BotSkill, [number, number]> = {
  casual: [32, 52],
  ranked: [52, 78],
  demon: [78, 105],
};

export const BOT_PROFILES = [
  { name: "NEONRAT", color: "#5cc8db" },
  { name: "KEYSMITH", color: "#a78bda" },
  { name: "V0LTA", color: "#6fce9a" },
] as const;
