import { Check, ChevronLeft, Clipboard, Flame, Gauge, Keyboard, Radio, Settings2, Users, WifiOff, X } from "lucide-react";
import { useMemo, useState } from "react";
import "./styles.css";
import { calculateAccuracy, calculateWpm, type Player } from "./game/core";
import { usePracticeGame } from "./game/usePracticeGame";

interface AppProps {
  backendEnabled: boolean;
  liveActions?: { create: () => void; join: (code: string) => void; busy: boolean; error?: string };
}

export default function App({ backendEnabled, liveActions }: AppProps) {
  const game = usePracticeGame();
  const [showSettings, setShowSettings] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  return (
    <main className="app-shell">
      <Backdrop active={game.screen === "landing"} />
      <div className="connection-pill" data-online={backendEnabled}>
        {backendEnabled ? <Radio size={13} /> : <WifiOff size={13} />}
        {backendEnabled ? "Convex connected" : "Practice mode"}
      </div>

      {game.screen === "landing" && (
        <Landing
          backendEnabled={backendEnabled}
          joinCode={joinCode}
          setJoinCode={setJoinCode}
          onPractice={game.enterPractice}
          onSettings={() => setShowSettings(true)}
          onCreateLive={liveActions?.create}
          onJoinLive={() => liveActions?.join(joinCode)}
          liveBusy={liveActions?.busy}
          liveError={liveActions?.error}
        />
      )}
      {game.screen === "lobby" && (
        <Lobby
          roomCode={game.roomCode}
          players={game.players}
          onReady={game.toggleReady}
          onStart={game.startRace}
          onLeave={game.home}
        />
      )}
      {game.screen === "arena" && (
        <Arena
          roomCode={game.roomCode}
          players={game.players}
          phase={game.phase}
          countdown={game.countdown}
          text={game.text}
          elapsed={game.elapsed}
          burn={game.burn}
          shake={game.shake}
        />
      )}
      {game.screen === "results" && (
        <Results
          players={game.players}
          textLength={game.text.length}
          elapsed={game.elapsed}
          onAgain={game.startRace}
          onExit={game.home}
        />
      )}

      {showSettings && (
        <SettingsDialog
          settings={game.settings}
          onChange={game.setSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </main>
  );
}

function Backdrop({ active }: { active: boolean }) {
  const glyphs = ["A", "S", "D", "F", "J", "K", "L", ";"];
  const embers = [9, 19, 33, 46, 61, 74, 88];

  return <div className={`backdrop ${active ? "is-landing" : ""}`} aria-hidden="true">
    <div className="backdrop-vignette" />
    <svg className="race-field" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="laneStroke" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9c62" stopOpacity="0" />
          <stop offset=".3" stopColor="#ff9c62" stopOpacity=".12" />
          <stop offset="1" stopColor="#ff5a2e" stopOpacity=".34" />
        </linearGradient>
        <linearGradient id="crossStroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#697080" stopOpacity="0" />
          <stop offset=".5" stopColor="#697080" stopOpacity=".18" />
          <stop offset="1" stopColor="#697080" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="lane-lines">
        {[-260, 50, 300, 510, 690, 910, 1090, 1300, 1550, 1860].map((x) => <path key={x} d={`M 800 376 L ${x} 1040`} />)}
      </g>
      <g className="cross-lines">
        <path d="M 480 440 Q 800 420 1120 440" />
        <path d="M 340 505 Q 800 470 1260 505" />
        <path d="M 190 610 Q 800 555 1410 610" />
        <path d="M 40 760 Q 800 680 1560 760" />
        <path d="M -100 965 Q 800 850 1700 965" />
      </g>
      <g className="speed-dashes">
        <path d="M 800 376 L 50 1040" pathLength="100" />
        <path d="M 800 376 L 510 1040" pathLength="100" />
        <path d="M 800 376 L 1090 1040" pathLength="100" />
        <path d="M 800 376 L 1550 1040" pathLength="100" />
      </g>
      <path className="horizon-signal" d="M 350 377 Q 800 350 1250 377" pathLength="100" />
    </svg>
    <div className="glyph-stream glyph-stream-left">{glyphs.slice(0, 4).map((glyph, index) => <span key={glyph} style={{ animationDelay: `${index * -1.7}s` }}>{glyph}</span>)}</div>
    <div className="glyph-stream glyph-stream-right">{glyphs.slice(4).map((glyph, index) => <span key={glyph} style={{ animationDelay: `${index * -1.9 - .8}s` }}>{glyph}</span>)}</div>
    <div className="heat-horizon" />
    {embers.map((left, index) => <i className="ember" key={left} style={{ left: `${left}%`, animationDelay: `${index * -1.45}s` }} />)}
    <div className="film-grain" />
  </div>;
}

function Wordmark({ compact = false }: { compact?: boolean }) {
  return <div className={`wordmark ${compact ? "compact" : ""}`} aria-label="Hot Keys">
    {"HOT".split("").map((letter) => <span className="keycap hot" key={letter}>{letter}</span>)}
    <b />
    {"KEYS".split("").map((letter) => <span className="keycap" key={letter}>{letter}</span>)}
  </div>;
}

function Landing({ backendEnabled, joinCode, setJoinCode, onPractice, onSettings, onCreateLive, onJoinLive, liveBusy, liveError }: {
  backendEnabled: boolean; joinCode: string; setJoinCode: (value: string) => void; onPractice: () => void; onSettings: () => void;
  onCreateLive?: () => void; onJoinLive?: () => void; liveBusy?: boolean; liveError?: string;
}) {
  return <section className="screen landing">
    <button className="icon-button settings-button" onClick={onSettings} aria-label="Game settings"><Settings2 size={18} /></button>
    <div className="landing-inner">
      <Wordmark />
      <div className="brand-fuse" aria-hidden="true"><span /><i /></div>
      <p className="tagline">Type faster than the fire.</p>
      <div className="landing-actions">
        <button className="primary-button" onClick={onPractice}><Flame size={18} /> Start practice race</button>
        {backendEnabled && <button className="secondary-button live-create" onClick={onCreateLive} disabled={liveBusy}><Users size={17} /> Create live room</button>}
        <div className="separator"><span />or join a live room<span /></div>
        <div className="join-row">
          <input
            value={joinCode}
            onChange={(event) => setJoinCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
            placeholder="ROOM CODE"
            aria-label="Room code"
            maxLength={6}
            disabled={!backendEnabled}
          />
          <button className="secondary-button" onClick={onJoinLive} disabled={!backendEnabled || joinCode.length < 4 || liveBusy}>Join</button>
        </div>
        {!backendEnabled && <p className="setup-note">Connect Convex to unlock live multiplayer. Practice is ready now.</p>}
        {liveError && <p className="setup-note error">{liveError}</p>}
      </div>
    </div>
    <div className="landing-telemetry left"><i /> INPUT // READY</div>
    <div className="landing-telemetry right"><i /> FUSE // ARMED</div>
    <div className="steps"><span><b>01</b> enter the race</span><span><b>02</b> ready up</span><span><b>03</b> outrun the fuse</span></div>
  </section>;
}

export function Lobby({ roomCode, players, onReady, onStart, onLeave, isHost = true }: {
  roomCode: string; players: Player[]; onReady: () => void; onStart: () => void; onLeave: () => void; isHost?: boolean;
}) {
  const me = players.find((player) => player.isYou);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard?.writeText(roomCode);
    setCopied(true); window.setTimeout(() => setCopied(false), 1400);
  };
  return <section className="screen lobby">
    <button className="text-button leave" onClick={onLeave}><ChevronLeft size={16} /> Leave</button>
    <div className="eyebrow"><Users size={14} /> Practice lobby</div>
    <div className="room-code"><strong>{roomCode}</strong><button className="copy-button" onClick={copy}>{copied ? <Check size={14} /> : <Clipboard size={14} />}{copied ? "Copied" : "Copy"}</button></div>
    <p className="muted">Three rivals are warmed up and waiting.</p>
    <div className="player-grid">
      {players.map((player, index) => <PlayerCard key={player.id} player={player} delay={index * 70} />)}
    </div>
    <div className="lobby-actions">
      <button className={`secondary-button ${me?.ready ? "ready" : ""}`} onClick={onReady}>{me?.ready ? <Check size={16} /> : null}{me?.ready ? "Ready" : "Ready up"}</button>
      {isHost ? <button className="primary-button" onClick={onStart} disabled={players.length < 2 || !players.every((player) => player.ready)}><Flame size={17} /> Start match</button> : <span className="host-wait">Waiting for the host…</span>}
    </div>
  </section>;
}

function PlayerCard({ player, delay }: { player: Player; delay: number }) {
  return <article className={`player-card ${player.ready ? "is-ready" : ""}`} style={{ animationDelay: `${delay}ms` }}>
    <div className="avatar" style={{ color: player.color }}>{player.name[0]}</div>
    <strong>{player.isYou ? "YOU" : player.name}</strong>
    <span>{player.ready ? "READY" : "NOT READY"}</span>
  </article>;
}

export function Arena({ roomCode, players, phase, countdown, text, elapsed, burn, shake }: {
  roomCode: string; players: Player[]; phase: string; countdown: number; text: string; elapsed: number; burn: number; shake: number;
}) {
  const me = players.find((player) => player.isYou)!;
  const others = players.filter((player) => !player.isYou);
  const buffer = Math.max(0, me.typed - burn);
  const danger = burn === 0 ? "DORMANT" : buffer < 6 ? "CRITICAL" : buffer < 15 ? "HEATING" : "BURNING";
  const minutes = Math.floor(elapsed / 60);
  const seconds = String(Math.floor(elapsed % 60)).padStart(2, "0");
  return <section className="screen arena">
    <header className="arena-header"><span>ROOM <b>{roomCode}</b></span><span>{minutes}:{seconds}</span><span className={`danger ${danger.toLowerCase()}`}>FUSE {danger}</span></header>
    <div className="opponents">{others.map((player) => <Opponent key={player.id} player={player} burn={burn} length={text.length} elapsed={elapsed} />)}</div>
    <div className="race-stage">
      <ProgressRail typed={me.typed} burn={burn} length={text.length} />
      <TypingLane key={shake} text={text} typed={me.typed} burn={burn} status={me.status} players={others} />
      {me.status !== "alive" && <div className={`race-banner ${me.status}`}>{me.status === "done" ? "FINISHED — WAITING FOR THE FIELD" : "BURNED OUT — SPECTATING"}</div>}
    </div>
    <div className="stats">
      <Stat value={calculateWpm(me.typed, Math.max(elapsed, 0.5))} label="WPM" />
      <Stat value={`${calculateAccuracy(me.typed, me.mistakes)}%`} label="Accuracy" />
      <Stat value={me.combo} label="Combo" hot={me.combo >= 25} />
      <Stat value={burn > 0 ? `${Math.round(buffer)} ch` : "—"} label="Lead on fire" />
    </div>
    {me.combo >= 25 && me.status === "alive" && <div className="hot-streak">HOT STREAK</div>}
    {phase === "countdown" && <div className="countdown"><strong key={countdown}>{countdown <= 0 ? "GO" : countdown}</strong><span>fingers on keys</span></div>}
  </section>;
}

function Opponent({ player, burn, length, elapsed }: { player: Player; burn: number; length: number; elapsed: number }) {
  const status = player.status === "done" ? "FINISHED" : player.status === "out" ? "BURNED" : "TYPING";
  return <div className="opponent-row">
    <span className="opponent-name"><i style={{ background: player.color }} />{player.name}</span>
    <div className="mini-track"><span className="burn-bar" style={{ width: `${burn / Math.max(length, 1) * 100}%` }} /><span style={{ width: `${player.typed / Math.max(length, 1) * 100}%`, background: player.color }} /></div>
    <span>{calculateWpm(player.typed, Math.max(elapsed, .5))} wpm</span><b data-status={player.status}>{status}</b>
  </div>;
}

function ProgressRail({ typed, burn, length }: { typed: number; burn: number; length: number }) {
  const total = Math.max(length, 1);
  return <div className="progress-rail"><span className="burn-line" style={{ width: `${Math.min(100, burn / total * 100)}%` }} /><i className="flame-tip" style={{ left: `${Math.min(100, burn / total * 100)}%` }} /><i className="cursor-tip" style={{ left: `${Math.min(100, typed / total * 100)}%` }} /></div>;
}

function TypingLane({ text, typed, burn, status, players }: { text: string; typed: number; burn: number; status: string; players: Player[] }) {
  const burnIndex = Math.floor(burn);
  return <div className="typing-frame"><div className="typing-lane">
    {Array.from(text).map((character, index) => {
      const ghost = players.find((player) => player.status === "alive" && player.typed === index);
      const state = index < burnIndex ? "burned" : index === burnIndex && burn > 0 ? "flame" : index < typed ? "typed" : index === typed && status === "alive" ? "current" : "pending";
      return <span key={index} className={state}>{character}{ghost && <i style={{ color: ghost.color }}>{ghost.name[0]}</i>}</span>;
    })}
  </div></div>;
}

function Stat({ value, label, hot = false }: { value: string | number; label: string; hot?: boolean }) {
  return <div className={hot ? "hot" : ""}><strong>{value}</strong><span>{label}</span></div>;
}

export function Results({ players, textLength, elapsed, onAgain, onExit }: { players: Player[]; textLength: number; elapsed: number; onAgain: () => void; onExit: () => void }) {
  const ranked = useMemo(() => [...players].sort((a, b) => {
    if (a.status === "done" && b.status !== "done") return -1;
    if (b.status === "done" && a.status !== "done") return 1;
    return a.status === "done" ? a.finishTime - b.finishTime : b.typed - a.typed;
  }), [players]);
  const winner = ranked[0];
  return <section className="screen results">
    <div className="eyebrow"><Gauge size={14} /> Race complete</div>
    <p className="winner-label">Winner</p><h1>{winner?.name}</h1><p className="muted">{winner?.status === "done" ? `cleared the line in ${winner.finishTime.toFixed(1)}s` : "last one standing"}</p>
    <div className="rank-table"><div className="rank-head"><span>#</span><span>Player</span><span>Result</span><span>WPM</span><span>Acc</span><span>Miss</span></div>
      {ranked.map((player, index) => <div className={`rank-row ${index === 0 ? "winner" : ""}`} key={player.id}>
        <b>{String(index + 1).padStart(2, "0")}</b><strong>{player.isYou ? "YOU" : player.name}</strong><span data-result={player.status}>{player.status === "done" ? `${player.finishTime.toFixed(1)}s` : `burned ${Math.round(player.typed / textLength * 100)}%`}</span><span>{player.wpm || calculateWpm(player.typed, elapsed)}</span><span>{calculateAccuracy(player.typed, player.mistakes)}%</span><span>{player.mistakes}</span>
      </div>)}
    </div>
    <div className="result-actions"><button className="primary-button" onClick={onAgain}><Flame size={17} /> Play again</button><button className="secondary-button" onClick={onExit}>Exit</button></div>
  </section>;
}

function SettingsDialog({ settings, onChange, onClose }: { settings: ReturnType<typeof usePracticeGame>["settings"]; onChange: ReturnType<typeof usePracticeGame>["setSettings"]; onClose: () => void }) {
  return <div className="dialog-backdrop" onMouseDown={onClose}><div className="dialog" role="dialog" aria-modal="true" aria-label="Game settings" onMouseDown={(event) => event.stopPropagation()}>
    <div className="dialog-title"><div><Settings2 size={18} /><strong>Race settings</strong></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div>
    <label>Fuse speed <span>{settings.burnSpeed.toFixed(2)} ch/s</span><input type="range" min="2" max="7" step=".25" value={settings.burnSpeed} onChange={(event) => onChange({ ...settings, burnSpeed: Number(event.target.value) })} /></label>
    <label>Rival skill<select value={settings.botSkill} onChange={(event) => onChange({ ...settings, botSkill: event.target.value as typeof settings.botSkill })}><option value="casual">Casual</option><option value="ranked">Ranked</option><option value="demon">Demon</option></select></label>
    <label>Text set<select value={settings.textSet} onChange={(event) => onChange({ ...settings, textSet: event.target.value as typeof settings.textSet })}><option value="cyber">Cyber</option><option value="pangram">Pangram</option><option value="zen">Zen</option></select></label>
    <button className="primary-button full" onClick={onClose}><Keyboard size={17} /> Save settings</button>
  </div></div>;
}
