import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import { Arena, Lobby, Results } from "../App";
import { calculateBurn, type Player } from "../game/core";

export interface LiveIdentity { roomId: string; sessionId: string }

export function LiveGame({ identity, onExit }: { identity: LiveIdentity; onExit: () => void }) {
  const data = useQuery(api.rooms.get, identity as never) as any;
  const setReady = useMutation(api.rooms.setReady);
  const start = useMutation(api.rooms.start);
  const reportProgress = useMutation(api.rooms.reportProgress);
  const reset = useMutation(api.rooms.reset);
  const [now, setNow] = useState(Date.now());
  const [typed, setTyped] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [shake, setShake] = useState(0);
  const localRef = useRef({ typed, mistakes, combo, bestCombo });
  localRef.current = { typed, mistakes, combo, bestCombo };

  const room = data?.room;
  const serverMe = data?.players?.find((player: any) => player._id === data.meId);
  const serverTyped = serverMe?.typed;
  const serverMistakes = serverMe?.mistakes;
  const serverStatus = serverMe?.status;
  const serverCombo = serverMe?.combo;
  const raceStarted = Boolean(room?.startsAt && now >= room.startsAt);
  const isRacing = room?.status === "racing" || (room?.status === "countdown" && raceStarted);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 50);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (serverTyped === undefined || serverMistakes === undefined) return;
    setTyped((value) => Math.max(value, serverTyped));
    setMistakes((value) => Math.max(value, serverMistakes));
    if (serverStatus !== "alive") setCombo(serverCombo ?? 0);
  }, [serverTyped, serverMistakes, serverStatus, serverCombo]);

  useEffect(() => {
    if (room?.status === "lobby") {
      setTyped(0); setMistakes(0); setCombo(0); setBestCombo(0);
    }
  }, [room?.status]);

  useEffect(() => {
    if (!isRacing || serverMe?.status !== "alive") return;
    const timer = window.setInterval(() => {
      void reportProgress({ ...identity, ...localRef.current } as never);
    }, 140);
    return () => window.clearInterval(timer);
  }, [identity, isRacing, reportProgress, serverMe?.status]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isRacing || serverMe?.status !== "alive" || !room?.text || event.metaKey || event.ctrlKey || event.altKey || event.key.length !== 1) return;
      event.preventDefault();
      if (event.key === room.text[localRef.current.typed]) {
        setTyped((value) => value + 1);
        setCombo((value) => { const next = value + 1; setBestCombo((best) => Math.max(best, next)); return next; });
      } else {
        setMistakes((value) => value + 1); setCombo(0); setShake(Date.now());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isRacing, room?.text, serverMe?.status]);

  const players = useMemo<Player[]>(() => (data?.players ?? []).map((player: any) => ({
    id: player._id,
    name: player.name,
    color: player.color,
    isYou: player._id === data.meId,
    ready: player.ready,
    typed: player._id === data.meId ? Math.max(typed, player.typed) : player.typed,
    mistakes: player._id === data.meId ? Math.max(mistakes, player.mistakes) : player.mistakes,
    combo: player._id === data.meId ? combo : player.combo,
    bestCombo: player._id === data.meId ? bestCombo : player.bestCombo,
    status: player.status,
    finishTime: player.finishTime ?? 0,
    wpm: player.wpm ?? 0,
  })), [bestCombo, combo, data, mistakes, typed]);

  if (data === undefined) return <div className="live-loading">IGNITING ROOM…</div>;
  if (!data || !room || !serverMe) return <div className="live-loading"><p>ROOM SIGNAL LOST</p><button className="secondary-button" onClick={onExit}>Back home</button></div>;

  if (room.status === "lobby") return <Lobby roomCode={room.code} players={players} isHost={data.isHost} onReady={() => void setReady({ ...identity, ready: !serverMe.ready } as never)} onStart={() => void start(identity as never)} onLeave={onExit} />;

  const elapsed = room.startsAt ? Math.max(0, (now - room.startsAt) / 1000) : 0;
  const countdown = room.startsAt ? Math.max(0, Math.ceil((room.startsAt - now) / 1000)) : 3;
  if (room.status === "finished") return <Results players={players} textLength={room.text?.length ?? 1} elapsed={elapsed} onAgain={() => data.isHost ? void reset(identity as never) : onExit()} onExit={onExit} />;

  return <Arena roomCode={room.code} players={players} phase={isRacing ? "run" : "countdown"} countdown={countdown} text={room.text ?? ""} elapsed={elapsed} burn={calculateBurn(elapsed, room.burnSpeed)} shake={shake} />;
}
