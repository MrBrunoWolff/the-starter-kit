import { schema, table, t } from "spacetimedb/server";
import { ScheduleAt } from "spacetimedb";

const pose = { x: t.f32(), y: t.f32(), voice: t.bool() };
const player = table(
  { public: true },
  {
    id: t.connectionId().primaryKey(),
    ...pose,
    seen: t.timestamp(),
  },
);
const member = table(
  {},
  {
    id: t.connectionId().primaryKey(),
    owner: t.identity().unique(),
    start: t.u64(),
    count: t.u16(),
  },
);
const signal = table(
  {},
  {
    id: t.u64().primaryKey().autoInc(),
    sender: t.connectionId(),
    recipient: t.identity().index("btree"),
    data: t.string(),
    sent: t.timestamp(),
  },
);
const timer = table(
  { scheduled: (): any => sweep },
  {
    id: t.u64().primaryKey().autoInc(),
    scheduled_at: t.scheduleAt(),
  },
);
const db = schema({ player, member, signal, timer });
export default db;
export const inbox = db.view({ public: true }, t.array(signal.rowType), (ctx) => [
  ...ctx.db.signal.recipient.filter(ctx.sender),
]);

export const move = db.reducer(pose, (ctx, state) => {
  const id = ctx.connectionId;
  if (!id || !(Math.hypot(state.x, state.y) <= 10)) return;
  const old = ctx.db.player.id.find(id);
  const seen = ctx.timestamp;
  if (old) {
    if (seen.microsSinceUnixEpoch - old.seen.microsSinceUnixEpoch >= 40000n)
      ctx.db.player.id.update({ id, ...state, seen });
  } else if (!ctx.db.member.owner.find(ctx.sender) && ctx.db.player.count() < 8n) {
    ctx.db.member.insert({ id, owner: ctx.sender, start: 0n, count: 0 });
    ctx.db.player.insert({ id, ...state, seen });
  }
});
export const send = db.reducer({ to: t.connectionId(), data: t.string() }, (ctx, { to, data }) => {
  const sender = ctx.connectionId;
  if (!sender || sender.isEqual(to) || !data || data.length > 16384) return;
  if (!ctx.db.player.id.find(sender)?.voice || !ctx.db.player.id.find(to)?.voice) return;
  const me = ctx.db.member.id.find(sender)!;
  const recipient = ctx.db.member.id.find(to)!.owner;
  const now = ctx.timestamp.microsSinceUnixEpoch;
  const fresh = now - me.start >= 10000000n;
  if (!fresh && me.count >= 120) return;
  ctx.db.member.id.update({
    ...me,
    start: fresh ? now : me.start,
    count: fresh ? 1 : me.count + 1,
  });
  ctx.db.signal.insert({ id: 0n, sender, recipient, data, sent: ctx.timestamp });
});
export const leave = db.clientDisconnected((ctx) => {
  if (!ctx.connectionId) return;
  ctx.db.player.id.delete(ctx.connectionId);
  ctx.db.member.id.delete(ctx.connectionId);
});
export const init = db.init((ctx) => {
  ctx.db.timer.insert({ id: 0n, scheduled_at: ScheduleAt.interval(5000000n) });
});
export const sweep = db.reducer({ tick: timer.rowType }, (ctx) => {
  if (!ctx.sender.isEqual(ctx.identity)) return;
  const cutoff = ctx.timestamp.microsSinceUnixEpoch - 20000000n;
  for (const p of [...ctx.db.player.iter()])
    if (p.seen.microsSinceUnixEpoch < cutoff) {
      ctx.db.player.id.delete(p.id);
      ctx.db.member.id.delete(p.id);
    }
  for (const s of [...ctx.db.signal.iter()])
    if (s.sent.microsSinceUnixEpoch < cutoff) ctx.db.signal.id.delete(s.id);
});
