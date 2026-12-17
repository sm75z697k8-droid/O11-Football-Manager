import { scenario, START } from "../src/model.ts";
import { step, metrics, command } from "../src/engine.ts";
const size = Number(process.argv[2] || 200);
const vals = [[], []];
for (let i = 0; i < size; i++)
  for (let c = 0; c <= 1; c++) {
    const m = scenario(Math.imul(i + 31, 199933) >>> 0);
    command(m, { type: "plan", value: { ...m.plan, cover: Boolean(c) } });
    while (m.tick < m.end) {
      if (m.needsReview) command(m, { type: "review" });
      step(m);
    }
    const s = metrics(m);
    vals[c].push({
      free: s.free,
      breaks: s.breaks,
      overlaps: s.overlaps,
      attacks: s.danger,
      crosses: s.crosses,
      shotsHome: s.shots[0] - 12,
      shotsAway: s.shots[1] - 8,
      goalsHome: s.home - 2,
      goalsAway: s.away - 1,
      fouls: s.fouls.reduce((x, y) => x + y) - 13,
      fuel: m.players[1].fuel,
      red: m.events.filter((e) => e.kind === "red").length,
      xg: m.stats[1].xg - 0.86,
    });
  }
console.log(size, "paired scenarios from tick", START);
for (const [c, v] of vals.entries()) {
  console.log(c ? "Track Shaw" : "Stay high");
  for (const k in v[0]) {
    const series = v.map((x) => x[k]).sort((a, b) => a - b);
    console.log(
      k,
      (series.reduce((a, b) => a + b) / size).toFixed(3),
      "p10 - p90",
      series[Math.floor(size * 0.1)].toFixed(1),
      series[Math.floor(size * 0.9)].toFixed(1),
    );
  }
}
