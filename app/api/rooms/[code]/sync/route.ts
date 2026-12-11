import { db } from "@/db";
import { roomPlayers, rooms } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ code: string }> };

interface SyncBody {
  playerId: string;
  pos?: { x: number; y: number };
  events?: unknown[];
  snapshot?: unknown;
  privates?: Record<string, unknown>;
}

export async function POST(req: Request, ctx: Ctx) {
  const { code: rawCode } = await ctx.params;
  const code = rawCode.toUpperCase();
  const body = (await req.json()) as SyncBody;

  const rows = await db
    .select({
      hostId: rooms.hostId,
      status: rooms.status,
      gameNo: rooms.gameNo,
      age: sql<number>`coalesce(extract(epoch from (now() - ${rooms.snapshotAt})), -1)::float`,
    })
    .from(rooms)
    .where(eq(rooms.code, code));
  if (rows.length === 0) return Response.json({ error: "not_found" }, { status: 404 });
  const room = rows[0];

  if (body.pos) {
    await db
      .update(roomPlayers)
      .set({ x: body.pos.x, y: body.pos.y, lastSeen: sql`now()` })
      .where(eq(roomPlayers.id, body.playerId));
  } else {
    await db.update(roomPlayers).set({ lastSeen: sql`now()` }).where(eq(roomPlayers.id, body.playerId));
  }

  if (room.hostId === body.playerId) {
    // L'hôte publie l'état et récupère les évènements des autres joueurs
    if (body.snapshot) {
      await db
        .update(rooms)
        .set({
          snapshot: body.snapshot,
          privates: body.privates ?? {},
          snapshotAt: sql`now()`,
          updatedAt: sql`now()`,
        })
        .where(eq(rooms.code, code));
    }
    const drained = await db.transaction(async (tx) => {
      const r = await tx.select({ events: rooms.events }).from(rooms).where(eq(rooms.code, code)).for("update");
      await tx.update(rooms).set({ events: [] }).where(eq(rooms.code, code));
      return (r[0]?.events ?? []) as unknown[];
    });
    const players = await db
      .select({
        id: roomPlayers.id,
        x: roomPlayers.x,
        y: roomPlayers.y,
        age: sql<number>`extract(epoch from (now() - ${roomPlayers.lastSeen}))::float`,
      })
      .from(roomPlayers)
      .where(eq(roomPlayers.roomCode, code));
    return Response.json({ status: room.status, events: drained, players });
  }

  // Joueur normal
  if (body.events && body.events.length > 0) {
    const tagged = body.events.map((e) => ({ ...(e as object), pid: body.playerId }));
    await db
      .update(rooms)
      .set({ events: sql`${rooms.events} || ${JSON.stringify(tagged)}::jsonb` })
      .where(eq(rooms.code, code));
  }
  const snap = await db
    .select({ snapshot: rooms.snapshot, privates: rooms.privates })
    .from(rooms)
    .where(eq(rooms.code, code));
  const privs = (snap[0]?.privates ?? {}) as Record<string, unknown>;
  return Response.json({
    status: room.status,
    gameNo: room.gameNo,
    hostAge: room.age,
    pub: snap[0]?.snapshot ?? null,
    me: privs[body.playerId] ?? null,
  });
}
