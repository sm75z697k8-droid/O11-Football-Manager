import {
  type Match,
  type Point,
  type Player,
  type Team,
  type Control,
  type EventKind,
  player,
  on,
  surname,
  START,
} from "./model.ts";
const limit = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const dir = (s: Team) => (s ? -1 : 1);
const other = (s: Team) => (s ? 0 : 1);
const relative = (s: Team, x: number) => (s ? 105 - x : x);
function rand(m: Match) {
  let x = m.rng;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  m.rng = x >>> 0;
  return m.rng / 4294967296;
}
function say(m: Match, p: Player, line: string) {
  m.line = line;
  m.lineAt = m.tick;
  m.side = p.team;
}
function log(
  m: Match,
  kind: EventKind,
  p: Player,
  detail: string,
  title = p.name,
) {
  m.events.push({
    kind,
    title,
    side: p.team,
    actor: p.id,
    detail,
    at: m.tick,
    id: m.events.length + 1,
  });
  say(m, p, detail);
}
export function command(m: Match, c: Control) {
  if (m.tick >= m.end) return;
  if (c.type === "review") {
    m.needsReview = false;
    return;
  }
  if (c.type === "plan") {
    const cover = m.plan.cover !== c.value.cover;
    m.plan = { ...c.value };
    const wide =
      m.players.find((p) => on(p) && p.role === "RW") ?? player(m, 7);
    log(
      m,
      "change",
      wide,
      cover
        ? surname(wide) +
            (m.plan.cover ? " will track Shaw." : " will stay high.")
        : m.plan.mentality +
            " • " +
            (m.plan.press ? "High press" : "Standard press") +
            (m.plan.compact ? " • Narrow" : " • Standard width"),
      "Tactical change",
    );
  } else if (!c.value) m.queue = null;
  else if (
    m.subs > 0 &&
    m.players.some((p) => !p.team && p.id === c.value?.out && on(p)) &&
    m.players.some(
      (p) =>
        !p.team &&
        p.id === c.value?.in &&
        p.status === "bench" &&
        (p.pos === "GK") === (player(m, c.value!.out).role === "GK"),
    )
  )
    m.queue = { ...c.value };
}
export function completeSub(m: Match) {
  if (!m.queue || m.subs <= 0) return;
  const a = player(m, m.queue.out),
    b = player(m, m.queue.in);
  m.queue = null;
  if (!on(a) || b.status !== "bench") return;
  a.status = "off";
  b.status = "on";
  b.entered = m.tick;
  b.role = a.role;
  b.home = { ...a.home };
  b.x = a.x;
  b.y = a.y;
  m.subs--;
  if (m.owner === a.id) m.owner = b.id;
  log(
    m,
    "sub",
    b,
    "ON  " + b.no + " " + b.name + "   /   OFF  " + a.no + " " + a.name,
    "Substitution",
  );
}
function possession(m: Match, p: Player, delay = 0) {
  const old = player(m, m.owner);
  if (old.team !== p.team) {
    m.segment++;
    m.watched = false;
    m.lastChange = m.tick;
    m.transition = !p.team && !delay && p.x < 60;
    m.last = 0;
  } else m.last = delay ? 0 : old.id;
  m.owner = p.id;
  m.flight = null;
  m.decide = m.tick + delay + 5 + Math.floor(rand(m) * 9);
  if (!delay && p.id === 103 && p.x < 39) {
    m.analysis.overlaps++;
    if (!m.players.some((a) => on(a) && a.team === 0 && dist(a, p) < 5.5)) {
      m.analysis.free++;
      log(
        m,
        "chance",
        p,
        "Shaw receives in space down the left.",
        "Free on the left",
      );
    }
  }
}
function dead(m: Match, p: Player, wait: number) {
  possession(m, p, wait);
  m.restart = m.tick + wait;
  m.transition = false;
  m.last = 0;
  m.ball = { x: p.x, y: p.y };
  completeSub(m);
}
function closest(m: Match, side: Team, pt: Point, keeper = false) {
  let best: Player | undefined,
    d = Infinity;
  for (const p of m.players)
    if (on(p) && p.team === side && (keeper || p.role !== "GK")) {
      const k = dist(p, pt);
      if (k < d) {
        d = k;
        best = p;
      }
    }
  return best ?? m.players.find((p) => on(p) && p.team === side)!;
}
export function foul(m: Match, d: Player, p: Player, severity: number) {
  m.stats[d.team].fouls++;
  const detail = "Late challenge on " + surname(p);
  if (severity < 0.003 || (severity < 0.158 && d.booked)) {
    log(
      m,
      "red",
      d,
      (severity < 0.003 ? "Straight red" : "Second yellow") + " • " + detail,
    );
    d.status = "red";
    d.rating -= 1;
    if (m.queue?.out === d.id) m.queue = null;
    if (!d.team) m.needsReview = true;
  } else if (severity < 0.158) {
    d.booked = true;
    d.rating -= 0.27;
    log(m, "yellow", d, detail);
  } else log(m, "foul", d, detail, "Free kick");
  dead(m, p, 72);
}
function adjust(p: Player, delta: number) {
  if (p.rating) p.rating = limit(p.rating + delta, 3, 10);
}
function travel(
  m: Match,
  p: Player,
  to: Point,
  receiver: number,
  outcome: NonNullable<Match["flight"]>["outcome"],
  xg = 0,
) {
  const ticks = Math.max(2, Math.round((4 * dist(p, to)) / (xg ? 25 : 16)));
  m.flight = {
    to,
    from: { ...m.ball },
    receiver,
    outcome,
    xg,
    start: m.tick,
    end: m.tick + ticks,
  };
}
function shoot(m: Match, p: Player, pressure: number) {
  const goal = relative(p.team, 105),
    range = dist(p, { x: goal, y: 34 });
  const gk = player(m, p.team ? 1 : 101);
  const xg = limit(
    0.335 *
      Math.exp(-range / 13) *
      (1 - Math.min(0.62, Math.abs(34 - p.y) / 28)) *
      (pressure < 3 ? 0.73 : 1),
    0.017,
    0.58,
  );
  const s = m.stats[p.team];
  s.shots++;
  s.xg += xg;
  const quality = limit(
    (p.finish / 76) * (0.72 + p.fuel / 250) * (0.99 + (76 - gk.skill) / 200),
    0.45,
    1.3,
  );
  const draw = rand(m);
  const outcome =
    draw < xg * quality
      ? "goal"
      : draw < Math.max(0.3, 0.31 + xg * 0.67) * quality
        ? "save"
        : "miss";
  const y =
    34 +
    (rand(m) < 0.5 ? -1 : 1) *
      (outcome === "miss" ? 4.3 + rand(m) * 5 : rand(m) * 3.35);
  travel(
    m,
    p,
    { x: outcome === "save" ? gk.x : goal, y: outcome === "save" ? gk.y : y },
    gk.id,
    outcome,
    xg,
  );
  say(m, p, surname(p) + " shoots!");
}
function land(m: Match, p: Player) {
  const f = m.flight!,
    r = player(m, f.receiver);
  m.flight = null;
  if (f.outcome === "pass") {
    possession(m, r);
    if (p.team !== r.team) {
      adjust(r, 0.028);
      say(m, r, surname(r) + " cuts out the pass.");
    } else {
      adjust(p, 0.008);
      say(m, r, surname(p) + " finds " + surname(r) + ".");
    }
  } else if (f.outcome === "out") {
    say(m, r, "Out for a throw. " + surname(r) + " takes it.");
    dead(m, r, 54);
  } else {
    const s = m.stats[p.team];
    if (f.outcome !== "miss") s.target++;
    if (f.outcome === "goal") {
      s.goals++;
      adjust(p, 0.85);
      const a = m.last && m.last !== p.id ? player(m, m.last) : null;
      if (a) adjust(a, 0.44);
      log(m, "goal", p, a ? "Assist  " + a.name : "Unassisted");
      const taker = closest(m, r.team, { x: 52.5, y: 34 });
      taker.x = 52.5;
      taker.y = 34;
      dead(m, taker, 82);
    } else {
      const saved = f.outcome === "save";
      if (saved) adjust(r, 0.1);
      log(
        m,
        "shot",
        p,
        saved
          ? surname(r) + " saves from " + surname(p) + "."
          : surname(p) + " puts it wide.",
        saved ? "Saved" : "Wide",
      );
      dead(m, r, saved ? 22 : 73);
    }
  }
}
function pass(m: Match, p: Player, active: Player[], pressure: number) {
  const side = p.team,
    dx = dir(side),
    high = relative(side, p.x) > 70;
  let best: Player | undefined,
    max = -Infinity;
  for (const r of active) {
    if (r.team !== side || r === p || r.role === "GK") continue;
    const d = dist(p, r);
    if (d > 40 || d < 3) continue;
    const freedom = dist(r, closest(m, other(side), r));
    const depth = dx * (r.x - p.x);
    let score =
      rand(m) * 18 +
      limit(depth, -25, 23) * 0.31 -
      d * 0.53 +
      Math.min(10, freedom) * 0.65;
    if (high) score -= Math.abs(r.y - 34) * 0.25;
    if (r.role === "ST" && relative(side, r.x) > 89 && d > 23) score -= 18;
    if (p.id === 111 && r.id === 103 && p.x < 50) score += 16;
    if (side && r.id === 111 && !m.plan.cover && p.x > 36) score += 6;
    if (r.id === m.last) score -= 6;
    if (!side && r.role === "RW" && m.transition && !m.plan.cover) score += 8;
    if (score > max) {
      max = score;
      best = r;
    }
  }
  if (!best) {
    const safe = active.find(
      (a) => a !== p && a.team === side && a.role !== "GK",
    );
    if (!safe) return;
    best = safe;
  }
  const d = dist(p, best),
    threat = closest(m, other(side), best);
  const margin = dist(best, threat);
  const risk = limit(
    0.045 +
      d * 0.0045 +
      (pressure < 3 ? 0.13 : 0) +
      (margin < 4 ? 0.16 : 0) +
      (75 - p.skill) * 0.005 +
      (68 - p.fuel) * 0.002,
    0.07,
    0.58,
  );
  const error = p.role === "GK" ? 1 : rand(m);
  const receiver = error < risk ? threat : best;
  if (side && p.x < 32 && p.y > 49 && best.y < 45) m.analysis.crosses++;
  travel(
    m,
    p,
    { x: receiver.x, y: receiver.y },
    receiver.id,
    error < risk * 0.24 ? "out" : "pass",
  );
}
function move(m: Match, active: Player[], owner: Player) {
  const ball = m.ball;
  const pursuing = closest(m, other(owner.team), ball);
  const hunting = m.plan.press;
  const shaw = player(m, 103);
  const behind = m.stats[1].goals < m.stats[0].goals;
  const cover = active.find((p) => !p.team && p.role === "RW");
  for (const p of active) {
    const side = p.team,
      d = dir(side),
      has = side === owner.team,
      back = p.role.endsWith("B"),
      keeper = p.role === "GK";
    const offset = side
      ? behind
        ? 4
        : 0
      : m.plan.mentality === "Positive"
        ? 4
        : m.plan.mentality === "Cautious"
          ? -5
          : 0;
    let x = p.home.x + (ball.x - 52) * 0.48 + d * ((has ? 1 : -5) + offset),
      y = p.home.y + (ball.y - 34) * 0.25;
    let sprint = false;
    if (!side && m.plan.compact) y = 34 + (y - 34) * 0.76;
    if (keeper) {
      x = relative(side, limit(relative(side, ball.x) * 0.093, 1.6, 7));
      y = 34 + limit((ball.y - 34) * 0.21, -5, 5);
    } else if (m.tick < m.restart && p === owner) {
      x = p.x;
      y = p.y;
    } else if (!m.flight && p === owner) {
      x = relative(side, 96);
      y = 34 + (p.y - 34) * 0.67;
      sprint = true;
    } else if (m.flight && m.flight.receiver === p.id) {
      x = m.flight.to.x;
      y = m.flight.to.y;
    } else if (
      p === pursuing &&
      m.tick >= m.restart &&
      (!m.flight || p.team !== owner.team)
    ) {
      x = ball.x - d * 1.15;
      y = ball.y;
      sprint = true;
    } else if (
      p === cover &&
      m.plan.cover &&
      on(shaw) &&
      owner.team &&
      shaw.x < 62
    ) {
      x = shaw.x - 2;
      y = shaw.y - 1;
      sprint = true;
    } else if (p === cover && !has && !m.plan.cover) {
      x = Math.max(x, 51);
    } else if (p.id === 103 && has && ball.y > 36 && ball.x < 70) {
      x = Math.max(5, ball.x - 10);
      y = 61;
      sprint = true;
    } else if (p.id === 111 && has) {
      x = limit(ball.x - 15, 9, 65);
      y = 50;
    } else if (!has && back && Math.abs(p.home.y - ball.y) < 16) {
      x = ball.x - d * 5;
      y = p.home.y * 0.54 + ball.y * 0.46;
    }
    if (
      !has &&
      !side &&
      hunting &&
      !back &&
      !keeper &&
      Math.hypot(ball.x - p.x, ball.y - p.y) < 17
    ) {
      x = ball.x + 2;
      y = ball.y;
      sprint = true;
    }
    if (!has && owner.role === "GK" && !keeper) {
      x = relative(side, Math.min(65, relative(side, x)));
    }
    if (
      p !== owner &&
      m.tick >= m.restart &&
      !keeper &&
      m.flight?.receiver !== p.id
    ) {
      for (const a of active) {
        const sx = p.x - a.x,
          sy = p.y - a.y,
          dd = sx * sx + sy * sy;
        if (p !== a && dd < 10 && a.team === p.team) {
          x += sx * 1.8;
          y += sy * 1.8;
        }
      }
    }
    x = limit(x, 1, 104);
    y = limit(y, 1, 67);
    const distance = Math.hypot(x - p.x, y - p.y);
    const maxSpeed =
      (sprint ? 6.5 : 4.1) *
      (p.pace / 78) *
      (0.6 + p.fuel / 200) *
      (p === owner ? 0.41 : 1);
    const step = Math.min(maxSpeed * 0.25, distance * 0.31);
    if (distance > 0.01) {
      p.x += (step * (x - p.x)) / distance;
      p.y += (step * (y - p.y)) / distance;
    }
    p.fuel = Math.max(
      14,
      p.fuel -
        (keeper
          ? 0.00045
          : 0.0009 +
            step * (sprint ? 0.0044 : 0.0027) +
            (hunting && !side ? 0.00048 : 0)),
    );
    if (p.entered && !p.rating && m.tick - p.entered >= 480) p.rating = 6.7;
  }
}
export function step(m: Match) {
  if (m.tick >= m.end || m.needsReview) return;
  m.tick++;
  if (m.tick === m.end) {
    m.queue = null;
    log(m, "end", player(m, 1), "The final whistle blows.", "Full time");
    return;
  }
  const p = player(m, m.owner),
    active = m.players.filter(on);
  move(m, active, p);
  if (m.plan.cover) m.analysis.coverTicks++;
  if (m.tick < m.restart) return;
  m.stats[p.team].poss++;
  if (m.flight) {
    const f = m.flight,
      t = (m.tick - f.start) / (f.end - f.start);
    m.ball = {
      x: f.from.x + (f.to.x - f.from.x) * t,
      y: f.from.y + (f.to.y - f.from.y) * t,
    };
    if (m.tick >= f.end) land(m, p);
    return;
  }
  m.ball = { x: p.x + dir(p.team) * 0.85, y: p.y };
  if (!p.team && m.transition && p.x > 70 && m.tick - m.lastChange < 48) {
    m.analysis.breaks++;
    m.transition = false;
  }
  if (p.team && p.x < 35 && p.y > 42 && !m.watched) {
    m.analysis.danger++;
    m.watched = true;
  }
  if (m.tick < m.decide) return;
  const opp = closest(m, other(p.team), p),
    gap = dist(opp, p);
  const fatigue = (opp.fuel - p.fuel) * 0.0025;
  if (p.role !== "GK" && gap < 4.4 && rand(m) < 0.68) {
    const chance =
      0.43 +
      (opp.tackle - p.skill) * 0.006 +
      fatigue +
      (opp.booked ? -0.07 : 0) +
      (!opp.team && m.plan.press ? 0.08 : 0);
    if (rand(m) < 0.03 + (!opp.team && m.plan.press ? 0.02 : 0)) {
      foul(m, opp, p, rand(m));
      return;
    }
    if (rand(m) < chance) {
      possession(m, opp);
      adjust(opp, 0.03);
      say(m, opp, surname(opp) + " wins the tackle.");
      return;
    }
  }
  const range = Math.hypot(105 - relative(p.team, p.x), 34 - p.y);
  if (
    range < 24 &&
    Math.abs(34 - p.y) < 18 &&
    rand(m) < (range < 13 ? 0.4 : range < 20 ? 0.147 : 0.05)
  ) {
    shoot(m, p, gap);
    return;
  }
  m.decide = m.tick + 5 + Math.floor(rand(m) * 6);
  if (
    p.role === "GK" ||
    gap < 5 ||
    relative(p.team, p.x) > 96 ||
    rand(m) < 0.79
  )
    pass(m, p, active, gap);
}
export function metrics(m: Match) {
  return {
    minutes: (m.tick - START) / 240,
    ...m.analysis,
    home: m.stats[0].goals,
    away: m.stats[1].goals,
    shots: m.stats.map((x) => x.shots),
    fouls: m.stats.map((x) => x.fouls),
  };
}
