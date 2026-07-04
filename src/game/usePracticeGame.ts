import { useCallback, useEffect, useRef, useState } from "react";
import { BOT_PROFILES, BOT_RANGES, TEXTS, type BotSkill, type TextSet } from "./content";
import { calculateBurn, calculateWpm, makeRoomCode, type Player } from "./core";

export type GameScreen = "landing" | "lobby" | "arena" | "results";
export type GamePhase = "idle" | "countdown" | "run" | "over";

export interface GameSettings {
  burnSpeed: number;
  botSkill: BotSkill;
  textSet: TextSet;
}

const newPlayer = (name: string, isYou: boolean, color: string): Player => ({
  id: name,
  name,
  color,
  isYou,
  ready: isYou,
  typed: 0,
  mistakes: 0,
  combo: 0,
  bestCombo: 0,
  status: "alive",
  finishTime: 0,
  wpm: 0,
});

export function usePracticeGame() {
  const [screen, setScreen] = useState<GameScreen>("landing");
  const [phase, setPhase] = useState<GamePhase>("idle");
  const [roomCode, setRoomCode] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [text, setText] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [burn, setBurn] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [shake, setShake] = useState(0);
  const [settings, setSettings] = useState<GameSettings>({ burnSpeed: 3.5, botSkill: "ranked", textSet: "cyber" });
  const playersRef = useRef(players);
  const stateRef = useRef({ phase, text, settings });
  const startedAt = useRef(0);
  const botState = useRef<Record<string, { cps: number; buffer: number; accuracy: number; stumble: number }>>({});
  const finishTimer = useRef<number | undefined>(undefined);

  useEffect(() => { playersRef.current = players; }, [players]);
  useEffect(() => { stateRef.current = { phase, text, settings }; }, [phase, text, settings]);

  const enterPractice = useCallback(() => {
    window.clearTimeout(finishTimer.current);
    setRoomCode(makeRoomCode());
    setScreen("lobby");
    setPhase("idle");
    setPlayers([
      newPlayer("YOU", true, "#ff7a3d"),
      ...BOT_PROFILES.map((bot) => ({ ...newPlayer(bot.name, false, bot.color), ready: true })),
    ]);
  }, []);

  const startRace = useCallback(() => {
    if (phase === "countdown" || phase === "run") return;
    const pool = TEXTS[settings.textSet];
    const raceText = pool[Math.floor(Math.random() * pool.length)];
    const [low, high] = BOT_RANGES[settings.botSkill];
    botState.current = Object.fromEntries(BOT_PROFILES.map((bot) => [bot.name, {
      cps: (low + Math.random() * (high - low)) * 5 / 60,
      buffer: 0,
      accuracy: 0.94 + Math.random() * 0.05,
      stumble: 0,
    }]));
    setText(raceText);
    setPlayers((current) => current.map((player) => ({
      ...player, typed: 0, mistakes: 0, combo: 0, bestCombo: 0,
      status: "alive", finishTime: 0, wpm: 0,
    })));
    setElapsed(0);
    setBurn(0);
    setScreen("arena");
    setPhase("countdown");
    setCountdown(3);
    let next = 3;
    const timer = window.setInterval(() => {
      next -= 1;
      setCountdown(next);
      if (next < 0) {
        window.clearInterval(timer);
        startedAt.current = performance.now();
        setCountdown(0);
        setPhase("run");
      }
    }, 800);
  }, [phase, settings]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (stateRef.current.phase !== "run") return;
      const t = (performance.now() - startedAt.current) / 1000;
      const nextBurn = calculateBurn(t, stateRef.current.settings.burnSpeed);
      setPlayers((current) => {
        const nextPlayers = current.map((player) => {
          if (player.status !== "alive") return player;
          let next = { ...player };
          if (!player.isYou) {
            const bot = botState.current[player.id];
            if (bot.stumble > 0) bot.stumble -= 0.05;
            else {
              if (Math.random() < 0.008) bot.stumble = 0.3 + Math.random() * 0.5;
              bot.buffer += bot.cps * 0.05 * (0.7 + Math.random() * 0.6);
              while (bot.buffer >= 1) {
                bot.buffer -= 1;
                if (Math.random() > bot.accuracy) next = { ...next, mistakes: next.mistakes + 1, combo: 0 };
                else next = { ...next, typed: next.typed + 1, combo: next.combo + 1, bestCombo: Math.max(next.bestCombo, next.combo + 1) };
              }
            }
          }
          if (next.typed >= stateRef.current.text.length) next = { ...next, status: "done", finishTime: t };
          else if (nextBurn > next.typed + 0.6) next = { ...next, status: "out", finishTime: t };
          if (next.status !== "alive") next.wpm = calculateWpm(next.typed, t);
          return next;
        });
        if (nextPlayers.length > 0 && nextPlayers.every((player) => player.status !== "alive")) {
          setPhase("over");
          window.clearTimeout(finishTimer.current);
          finishTimer.current = window.setTimeout(() => setScreen("results"), 900);
        }
        return nextPlayers;
      });
      setElapsed(t);
      setBurn(nextBurn);
    }, 50);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (stateRef.current.phase !== "run" || event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) return;
      const me = playersRef.current.find((player) => player.isYou);
      if (!me || me.status !== "alive") return;
      event.preventDefault();
      if (event.key === stateRef.current.text[me.typed]) {
        setPlayers((current) => current.map((player) => player.isYou ? {
          ...player,
          typed: player.typed + 1,
          combo: player.combo + 1,
          bestCombo: Math.max(player.bestCombo, player.combo + 1),
        } : player));
      } else {
        setShake(Date.now());
        setPlayers((current) => current.map((player) => player.isYou ? {
          ...player, mistakes: player.mistakes + 1, combo: 0,
        } : player));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleReady = () => setPlayers((current) => current.map((player) => player.isYou ? { ...player, ready: !player.ready } : player));
  const home = () => { window.clearTimeout(finishTimer.current); setScreen("landing"); setPhase("idle"); setPlayers([]); };

  return {
    screen, phase, roomCode, players, text, elapsed, burn, countdown, shake, settings,
    setSettings, enterPractice, startRace, toggleReady, home,
  };
}
