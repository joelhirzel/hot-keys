import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const roomStatus = v.union(v.literal("lobby"), v.literal("countdown"), v.literal("racing"), v.literal("finished"));
const playerStatus = v.union(v.literal("alive"), v.literal("done"), v.literal("out"));

export default defineSchema({
  rooms: defineTable({
    code: v.string(),
    hostSessionId: v.string(),
    status: roomStatus,
    textSet: v.union(v.literal("cyber"), v.literal("pangram"), v.literal("zen")),
    burnSpeed: v.number(),
    text: v.optional(v.string()),
    startsAt: v.optional(v.number()),
    finishedAt: v.optional(v.number()),
  }).index("by_code", ["code"]),

  players: defineTable({
    roomId: v.id("rooms"),
    sessionId: v.string(),
    name: v.string(),
    color: v.string(),
    ready: v.boolean(),
    typed: v.number(),
    mistakes: v.number(),
    combo: v.number(),
    bestCombo: v.number(),
    status: playerStatus,
    finishTime: v.optional(v.number()),
    wpm: v.optional(v.number()),
    lastSeenAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_room_session", ["roomId", "sessionId"]),
});
