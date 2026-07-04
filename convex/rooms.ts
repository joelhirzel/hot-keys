import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

const TEXTS = {
  cyber: [
    "The grid hums beneath your fingers and every keystroke buys you distance from the fire. The fuse never sleeps, never stumbles, never forgives. Stay sharp, stay fast, and let the burn chase someone slower tonight.",
    "Neon rain slides down the arcade glass while four cursors race a single flame. Speed is a habit, accuracy is a weapon, and hesitation is how good typists become smoke on the leaderboard.",
  ],
  pangram: [
    "The quick brown fox jumps over the lazy dog while a wizard quickly jinxed the gnomes before they vaporized. Pack my box with five dozen liquor jugs and watch the flame chase every idle hand across the keys.",
  ],
  zen: [
    "Breathe in, place your hands, and let the words arrive one at a time. There is no rush inside a clean rhythm; the fire only catches those who look back at their mistakes instead of the next letter.",
  ],
} as const;

const COLORS = ["#ff7a3d", "#5cc8db", "#a78bda", "#6fce9a"];
const codeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function roomCode() {
  return Array.from({ length: 6 }, () => codeAlphabet[Math.floor(Math.random() * codeAlphabet.length)]).join("");
}

function cleanName(value: string) {
  const name = value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 14);
  return name || "RACER";
}

function burnAt(elapsedSeconds: number, speed: number) {
  if (elapsedSeconds <= 4) return 0;
  const d = elapsedSeconds - 4;
  return speed * d + 0.03 * d * d;
}

export const get = query({
  args: { roomId: v.id("rooms"), sessionId: v.string() },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) return null;
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", args.roomId)).collect();
    const me = players.find((player) => player.sessionId === args.sessionId);
    if (!me) return null;
    return {
      room,
      meId: me._id,
      isHost: room.hostSessionId === args.sessionId,
      players: players.map((player) => ({
        _id: player._id,
        _creationTime: player._creationTime,
        roomId: player.roomId,
        name: player.name,
        color: player.color,
        ready: player.ready,
        typed: player.typed,
        mistakes: player.mistakes,
        combo: player.combo,
        bestCombo: player.bestCombo,
        status: player.status,
        finishTime: player.finishTime,
        wpm: player.wpm,
        lastSeenAt: player.lastSeenAt,
      })),
      serverNow: Date.now(),
    };
  },
});

export const create = mutation({
  args: {
    sessionId: v.string(), name: v.string(),
    textSet: v.union(v.literal("cyber"), v.literal("pangram"), v.literal("zen")),
    burnSpeed: v.number(),
  },
  handler: async (ctx, args) => {
    let code = roomCode();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const existing = await ctx.db.query("rooms").withIndex("by_code", (q) => q.eq("code", code)).unique();
      if (!existing) break;
      code = roomCode();
    }
    const roomId = await ctx.db.insert("rooms", {
      code, hostSessionId: args.sessionId, status: "lobby", textSet: args.textSet,
      burnSpeed: Math.min(7, Math.max(2, args.burnSpeed)),
    });
    const playerId = await ctx.db.insert("players", {
      roomId, sessionId: args.sessionId, name: cleanName(args.name), color: COLORS[0], ready: false,
      typed: 0, mistakes: 0, combo: 0, bestCombo: 0, status: "alive", lastSeenAt: Date.now(),
    });
    return { roomId, playerId, code };
  },
});

export const join = mutation({
  args: { code: v.string(), sessionId: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    const room = await ctx.db.query("rooms").withIndex("by_code", (q) => q.eq("code", args.code.toUpperCase())).unique();
    if (!room || room.status !== "lobby") throw new ConvexError("That room is not accepting racers.");
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", room._id)).collect();
    const existing = players.find((player) => player.sessionId === args.sessionId);
    if (existing) return { roomId: room._id, playerId: existing._id, code: room.code };
    if (players.length >= 4) throw new ConvexError("That room is full.");
    const playerId = await ctx.db.insert("players", {
      roomId: room._id, sessionId: args.sessionId, name: cleanName(args.name), color: COLORS[players.length], ready: false,
      typed: 0, mistakes: 0, combo: 0, bestCombo: 0, status: "alive", lastSeenAt: Date.now(),
    });
    return { roomId: room._id, playerId, code: room.code };
  },
});

export const setReady = mutation({
  args: { roomId: v.id("rooms"), sessionId: v.string(), ready: v.boolean() },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || room.status !== "lobby") throw new ConvexError("The lobby is closed.");
    const player = (await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", args.roomId)).collect()).find((candidate) => candidate.sessionId === args.sessionId);
    if (!player) throw new ConvexError("Player not found.");
    await ctx.db.patch(player._id, { ready: args.ready, lastSeenAt: Date.now() });
  },
});

export const start = mutation({
  args: { roomId: v.id("rooms"), sessionId: v.string() },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || room.status !== "lobby") throw new ConvexError("The race cannot be started.");
    if (room.hostSessionId !== args.sessionId) throw new ConvexError("Only the host can start the race.");
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", args.roomId)).collect();
    if (players.length < 2 || players.some((player) => !player.ready)) throw new ConvexError("Every racer must be ready.");
    const pool = TEXTS[room.textSet as keyof typeof TEXTS];
    const text = pool[Math.floor(Math.random() * pool.length)];
    const startsAt = Date.now() + 3200;
    await ctx.db.patch(room._id, { status: "countdown", text, startsAt, finishedAt: undefined });
    await Promise.all(players.map((player) => ctx.db.patch(player._id, {
      typed: 0, mistakes: 0, combo: 0, bestCombo: 0, status: "alive", finishTime: undefined, wpm: undefined,
    })));
  },
});

export const reportProgress = mutation({
  args: {
    roomId: v.id("rooms"), sessionId: v.string(), typed: v.number(), mistakes: v.number(), combo: v.number(), bestCombo: v.number(),
  },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || !room.text || !room.startsAt || (room.status !== "countdown" && room.status !== "racing")) return;
    const player = (await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", args.roomId)).collect()).find((candidate) => candidate.sessionId === args.sessionId);
    if (!player || player.status !== "alive") return;
    const now = Date.now();
    const elapsed = Math.max(0, (now - room.startsAt) / 1000);
    const typed = Math.min(room.text.length, Math.max(player.typed, Math.floor(args.typed)));
    const mistakes = Math.max(player.mistakes, Math.floor(args.mistakes));
    let status: "alive" | "done" | "out" = "alive";
    if (typed >= room.text.length) status = "done";
    else if (burnAt(elapsed, room.burnSpeed) > typed + 0.6) status = "out";
    const patch = {
      typed, mistakes, combo: Math.max(0, Math.floor(args.combo)), bestCombo: Math.max(player.bestCombo, Math.floor(args.bestCombo)),
      status, lastSeenAt: now,
      ...(status === "alive" ? {} : { finishTime: elapsed, wpm: Math.round((typed / 5) / Math.max(elapsed / 60, 1 / 60)) }),
    };
    await ctx.db.patch(player._id, patch);
    if (room.status === "countdown" && now >= room.startsAt) await ctx.db.patch(room._id, { status: "racing" });
    if (status !== "alive") {
      const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", args.roomId)).collect();
      if (players.every((candidate) => candidate._id === player._id || candidate.status !== "alive")) await ctx.db.patch(room._id, { status: "finished", finishedAt: now });
    }
  },
});

export const reset = mutation({
  args: { roomId: v.id("rooms"), sessionId: v.string() },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room || room.hostSessionId !== args.sessionId) throw new ConvexError("Only the host can reset the room.");
    const players = await ctx.db.query("players").withIndex("by_room", (q) => q.eq("roomId", args.roomId)).collect();
    await ctx.db.patch(room._id, { status: "lobby", text: undefined, startsAt: undefined, finishedAt: undefined });
    await Promise.all(players.map((player) => ctx.db.patch(player._id, { ready: false, status: "alive", typed: 0, mistakes: 0, combo: 0, bestCombo: 0, finishTime: undefined, wpm: undefined })));
  },
});
