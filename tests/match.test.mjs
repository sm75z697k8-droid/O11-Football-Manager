import { test } from "node:test";
import assert from "node:assert/strict";
import { scenario, START, frame, player, on, clock } from "../src/model.ts";
import { command, step, foul, completeSub } from "../src/engine.ts";
const sub = { type: "queue", value: { out: 2, in: 16 } };
function finish(m, perBatch = 1) {
  while (m.tick < m.end) {
    if (m.needsReview) command(m, { type: "review" });
    for (let i = 0; i < perBatch; i++) step(m);
  }
  return m;
}
test("The initial score and all 22 active players agree with the report", () => {
  const m = scenario(173);
  assert.equal(clock(m.tick), "67:24");
  assert.deepEqual(frame(m).score, [2, 1]);
  assert.equal(frame(m).men.length, 22);
  assert.equal(player(m, 2).booked, true);
  assert.equal(player(m, 2).fuel, 61);
  assert.equal(m.stats[0].shots, 12);
});
test("Only a stoppage can complete a valid, queued change once", () => {
  const m = scenario(34);
  command(m, sub);
  command(m, { type: "queue", value: null });
  completeSub(m);
  assert.equal(m.subs, 3);
  command(m, sub);
  step(m);
  assert.equal(m.subs, 3);
  for (let i = 0; i < 1600 && m.queue; i++) step(m);
  assert.equal(m.subs, 2);
  assert.equal(player(m, 2).status, "off");
  assert.equal(player(m, 16).status, "on");
  assert.equal(player(m, 16).rating, 0);
  command(m, sub);
  completeSub(m);
  assert.equal(m.subs, 2);
  assert.equal(m.events.filter((e) => e.kind === "sub").length, 1);
});
test("Second yellow freezes the clock, cancels the invalid sub and preserves the record", () => {
  const m = scenario(22),
    price = player(m, 10),
    dunn = player(m, 106);
  foul(m, price, dunn, 0.08);
  assert.ok(price.booked);
  assert.ok(!m.needsReview);
  command(m, { type: "queue", value: { out: 10, in: 14 } });
  foul(m, price, dunn, 0.08);
  assert.match(m.events.at(-1).detail, /Second yellow/);
  assert.equal(price.status, "red");
  assert.equal(m.subs, 3);
  assert.equal(m.queue, null);
  assert.equal(m.players.filter((p) => on(p) && !p.team).length, 10);
  step(m);
  assert.equal(m.tick, START);
  command(m, { type: "review" });
  step(m);
  assert.equal(m.tick, START + 1);
  command(m, { type: "queue", value: { out: 10, in: 14 } });
  assert.equal(m.queue, null);
});
test("A straight red has its own cause", () => {
  const m = scenario(1);
  foul(m, player(m, 5), player(m, 111), 0.001);
  assert.match(m.events.at(-1).detail, /Straight red/);
  assert.ok(m.needsReview);
});
test("Hayes goal survives two replay reads without mutating the live state", () => {
  const m = scenario(871);
  m.owner = 9;
  m.last = 8;
  m.flight = {
    to: { x: 105, y: 33 },
    from: { x: 85, y: 34 },
    receiver: 101,
    start: m.tick,
    end: m.tick + 3,
    outcome: "goal",
    xg: 0.2,
  };
  const clip = [];
  for (let i = 0; i < 3; i++) {
    step(m);
    clip.push(frame(m));
  }
  const copy = structuredClone(m);
  for (let i = 0; i < 2; i++) for (const f of clip) assert.ok(f.score[0] <= 3);
  assert.deepEqual(m, copy);
  assert.equal(m.stats[0].goals, 3);
  assert.equal(m.events.at(-1).actor, 9);
  assert.match(m.events.at(-1).detail, /Silva/);
});
test("Match speed, serialization and resuming during a pass preserve results", () => {
  const m = scenario(28176);
  command(m, sub);
  while (!m.flight) step(m);
  const copy = JSON.parse(JSON.stringify(m));
  assert.deepEqual(finish(m), finish(copy, 8));
  const after = structuredClone(m);
  step(m);
  command(m, sub);
  assert.deepEqual(after, m);
});
test("32 entire matches keep valid stats, positions, unique events and active players", () => {
  const results = new Set();
  for (let i = 0; i < 32; i++) {
    const m = scenario(78921 * (i + 1));
    while (m.tick < m.end) {
      if (m.needsReview) command(m, { type: "review" });
      step(m);
      if (m.tick % 53 === 0) {
        assert.ok(on(player(m, m.owner)));
        for (const p of m.players.filter(on))
          assert.ok(
            p.x >= 0 && p.y >= 0 && p.x <= 105 && p.y <= 68 && p.fuel > 0,
          );
      }
    }
    const goals = m.events.filter((e) => e.kind === "goal");
    for (const [side, s] of m.stats.entries()) {
      assert.equal(goals.filter((e) => e.side === side).length, s.goals);
      assert.ok(s.goals <= s.target && s.target <= s.shots);
    }
    assert.equal(m.events.length, new Set(m.events.map((e) => e.id)).size);
    assert.equal(clock(m.tick), "93:00");
    results.add(frame(m).score.join("-"));
  }
  assert.ok(results.size > 2);
});
