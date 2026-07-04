export type PlayerStatus = "alive" | "done" | "out";

export interface Player {
  id: string;
  name: string;
  color: string;
  isYou: boolean;
  ready: boolean;
  typed: number;
  mistakes: number;
  combo: number;
  bestCombo: number;
  status: PlayerStatus;
  finishTime: number;
  wpm: number;
}

export function calculateBurn(elapsedSeconds: number, speed = 3.5) {
  const grace = 4;
  const ramp = 0.06;
  if (elapsedSeconds <= grace) return 0;
  const racingFor = elapsedSeconds - grace;
  return speed * racingFor + 0.5 * ramp * racingFor * racingFor;
}

export function calculateWpm(characters: number, elapsedSeconds: number) {
  return Math.round((characters / 5) / Math.max(elapsedSeconds / 60, 1 / 60));
}

export function calculateAccuracy(typed: number, mistakes: number) {
  return typed + mistakes === 0 ? 100 : Math.round((typed / (typed + mistakes)) * 100);
}

export function makeRoomCode(random = Math.random) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[Math.floor(random() * alphabet.length)]).join("");
}
