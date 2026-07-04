import { ConvexProvider, ConvexReactClient, useMutation } from "convex/react";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { api } from "../convex/_generated/api";
import App from "./App";
import { LiveGame, type LiveIdentity } from "./live/LiveGame";

const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;

function sessionId() {
  const key = "hot-keys-session";
  const current = localStorage.getItem(key);
  if (current) return current;
  const created = crypto.randomUUID();
  localStorage.setItem(key, created);
  return created;
}

function ConnectedApp() {
  const createRoom = useMutation(api.rooms.create);
  const joinRoom = useMutation(api.rooms.join);
  const [identity, setIdentity] = useState<LiveIdentity | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sid = sessionId();

  const run = async (operation: () => Promise<any>) => {
    setBusy(true); setError("");
    try {
      const result = await operation();
      setIdentity({ roomId: result.roomId, sessionId: sid });
      history.replaceState(null, "", `?room=${result.code}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message.replace(/^.*Uncaught ConvexError: /, "") : "Could not reach that room.");
    } finally { setBusy(false); }
  };

  if (identity) return <LiveGame identity={identity} onExit={() => { setIdentity(null); history.replaceState(null, "", location.pathname); }} />;
  return <App backendEnabled liveActions={{
    busy, error,
    create: () => void run(() => createRoom({ sessionId: sid, name: "RACER", textSet: "cyber", burnSpeed: 3.5 } as never)),
    join: (code) => void run(() => joinRoom({ sessionId: sid, name: "RACER", code } as never)),
  }} />;
}

const root = createRoot(document.getElementById("root")!);
root.render(<StrictMode>{convexUrl ? <ConvexProvider client={new ConvexReactClient(convexUrl)}><ConnectedApp /></ConvexProvider> : <App backendEnabled={false} />}</StrictMode>);
