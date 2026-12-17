import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Crown,
  Pause,
  Play,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  ArrowRightLeft,
  Settings,
  Ellipsis,
  Maximize,
  Minimize,
  MessageSquare,
  RotateCcw,
  Waypoints,
  Shirt,
  X,
  Check,
  History,
  ChartNoAxesColumn,
  TriangleAlert,
  ArrowRight,
  ClipboardList,
  Users,
  Download,
} from "lucide-react";
import {
  type Team,
  type Match,
  type Player,
  type Event,
  team,
  on,
  clock,
  minute,
  surname,
  player,
  timeLeft,
  START,
} from "./model.ts";
import { Crest, Card, Brand } from "./Badges";
import { Pitch } from "./Pitch";
import { type Game, useMatch } from "./useMatch";
import { exportMatch } from "./storage";
import "./style.css";
function PitchIcon() {
  return (
    <svg
      width="24"
      height="17"
      viewBox="0 0 32 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <rect x="1" y="1" width="30" height="20" rx="1" />
      <path d="M16 1v20M1 7h5v8H1m30-8h-5v8h5" />
      <circle cx="16" cy="11" r="4" />
    </svg>
  );
}
function Rating({ p }: { p: Player }) {
  return (
    <strong
      className={
        p.rating >= 7.5 ? "good" : p.rating && p.rating < 6.5 ? "warn" : ""
      }
    >
      {p.rating ? p.rating.toFixed(1) : "–"}
    </strong>
  );
}
function Status({ p }: { p: Player }) {
  return p.status === "red" ? (
    <Card red />
  ) : p.booked ? (
    <Card />
  ) : p.entered ? (
    <span className="good">↑</span>
  ) : null;
}
function Stats({ m }: { m: Match }) {
  const [n, v] = m.stats,
    pct = Math.round((100 * n.poss) / (n.poss + v.poss));
  return (
    <div className="stats">
      {(
        [
          ["Possession", pct, 100 - pct],
          ["Shots", n.shots, v.shots],
          ["On target", n.target, v.target],
          ["xG", n.xg, v.xg],
          ["Fouls", n.fouls, v.fouls],
        ] as const
      ).map(([title, a, b]) => {
        const show = (x: number) =>
          title === "Possession" ? x + "%" : title === "xG" ? x.toFixed(2) : x;
        return (
          <div className="stat" key={title}>
            <div>
              <b>{show(a)}</b>
              <span>{title}</span>
              <b>{show(b)}</b>
            </div>
            <div className="bar">
              <i style={{ width: (100 * a) / (a + b || 1) + "%" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
function Timeline({ g, mini = false }: { g: Game; mini?: boolean }) {
  return (
    <div className={"timeline " + (mini ? "mini" : "")}>
      {g.m.events
        .slice()
        .reverse()
        .map((e) => {
          const clip = g.clips.find((c) => c.event.id === e.id);
          return (
            <button
              key={e.id}
              disabled={!mini && !clip}
              onClick={() => (clip ? g.showClip(clip) : g.open("events"))}
            >
              <time>{minute(e.at)}</time>
              <span className={"event-icon " + (e.side ? "blue" : "red")}>
                {e.kind === "yellow" || e.kind === "red" ? (
                  <Card red={e.kind === "red"} />
                ) : e.kind === "goal" ? (
                  "⚽"
                ) : e.kind === "sub" ? (
                  <ArrowRightLeft />
                ) : (
                  <Crest side={e.side} />
                )}
              </span>
              <span>
                {e.title}
                {!mini && <small>{e.detail}</small>}
              </span>
              {clip && !mini && <RotateCcw size={16} />}
            </button>
          );
        })}
    </div>
  );
}
function Ratings({
  g,
  side = 0,
  mini = false,
}: {
  g: Game;
  side?: Team;
  mini?: boolean;
}) {
  const { m, ui } = g;
  const list = m.players
    .filter(
      (p) => p.team === side && p.status !== "bench" && p.status !== "off",
    )
    .sort((a, b) => {
      const order = [
        "GK",
        "RB",
        "CB",
        "LB",
        "DM",
        "CM",
        "RM",
        "LM",
        "RW",
        "ST",
        "LW",
      ];
      return order.indexOf(a.role) - order.indexOf(b.role);
    });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = ref.current?.querySelector<HTMLButtonElement>(".selected");
    if (target && ref.current)
      ref.current.scrollTop = Math.max(
        0,
        target.offsetTop - ref.current.clientHeight / 2,
      );
  }, [ui.selected]);
  return (
    <div className={"ratings " + (mini ? "mini" : "")}>
      <div className="rate-head">
        <span>{mini ? "" : "#"}</span>
        {!mini && <span>Pos</span>}
        <span>Player</span>
        <span>Cond</span>
        <span>{mini ? "Rt" : "Rating"}</span>
      </div>
      <div className="rows" ref={ref}>
        {list.map((p) => (
          <button
            key={p.id}
            className={
              (ui.selected === p.id ? "selected " : "") +
              (p.status === "red" ? "dismissed" : "")
            }
            onClick={() => g.pick([p])}
            title={p.name}
            aria-label={
              p.name +
              " " +
              p.role +
              " " +
              Math.round(p.fuel) +
              "% " +
              (p.status === "red" ? "Sent off" : p.booked ? "Booked" : "")
            }
          >
            <span>{p.no}</span>
            {!mini && <span>{p.role}</span>}
            <span>
              {mini ? surname(p) : p.name} <Status p={p} />
            </span>
            <span className={p.fuel < 68 ? "warn" : ""}>
              {p.status === "red" ? "Off" : Math.round(p.fuel) + "%"}
              {!mini && (
                <i>
                  <b style={{ width: p.fuel + "%" }} />
                </i>
              )}
            </span>
            <Rating p={p} />
          </button>
        ))}
      </div>
    </div>
  );
}
function Rail({ g }: { g: Game }) {
  const { m, ui, a, clip } = g;
  return (
    <aside className="rail">
      <div className="league">
        <Crown fill="#b4bdc2" stroke="#161b1f" size={27} />
        Crown League
      </div>
      <div className="clock">
        <time>{clock(a.tick)}</time>
        <span>
          {clip ? "REP" : !timeLeft(m) ? "FT" : m.tick >= 21600 ? "+3" : "2H"}
        </span>
      </div>
      <div className="scores">
        {([0, 1] as const).map((s) => (
          <div className={"score " + (s ? "val" : "npt")} key={s}>
            <Crest side={s} />
            <b>{team(s)}</b>
            <em>{a.score[s]}</em>
          </div>
        ))}
      </div>
      <nav>
        {(["Stats", "Events", "Ratings"] as const).map((t) => (
          <button
            key={t}
            aria-pressed={t === ui.rail}
            onClick={() => g.update({ rail: t })}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="rail-body" key={ui.rail}>
        {ui.rail === "Stats" ? (
          <Stats m={m} />
        ) : ui.rail === "Events" ? (
          <Timeline g={g} mini />
        ) : (
          <Ratings g={g} mini />
        )}
      </div>
    </aside>
  );
}
function Formation({ g, side }: { g: Game; side: Team }) {
  const { m } = g;
  const rows = side
    ? [[109, 110], [111, 108, 106, 107], [103, 104, 105, 102], [101]]
    : [[11, 9, 7], [8, 10], [6], [3, 5, 4, 2], [1]];
  const replacements = (id: number) =>
    m.players.find((p) => p.id === id && p.status !== "off") ??
    m.players.find(
      (p) =>
        on(p) &&
        !p.team &&
        p.entered &&
        p.home.x === player(m, id).home.x &&
        p.home.y === player(m, id).home.y,
    );
  return (
    <div className={"formation " + (side ? "away" : "")}>
      <div className="shape">
        <b>{shape(m, side)}</b>
        <span>
          {side
            ? m.stats[1].goals < m.stats[0].goals
              ? "Attacking ↑"
              : "Balanced"
            : m.plan.mentality}
        </span>
      </div>
      <div className="field">
        <svg
          preserveAspectRatio="none"
          viewBox="0 0 260 280"
          className="lines"
          stroke="currentColor"
          fill="none"
        >
          <rect x=".5" y=".5" width="259" height="279" />
          <path d="M0 140h260M65 0v45h130V0M102 0v16h56V0M65 280v-45h130v45M102 280v-16h56v16M108 45q22 20 44 0M108 235q22-20 44 0M9 0a9 9 0 0 1-9 9M251 0a9 9 0 0 0 9 9M9 280a9 9 0 0 0-9-9M251 280a9 9 0 0 1 9-9" />
          <circle cx="130" cy="140" r="31" />
          <circle cx="130" cy="140" r="1" />
        </svg>
        {side === 1 && timeLeft(m) && (
          <i className={"threat " + (m.plan.cover ? "covered" : "")} />
        )}
        {rows.map((row, i) => (
          <div key={i} className="unit">
            {row.map((id) => {
              const p = replacements(id);
              if (!p || p.status === "red")
                return (
                  <span key={id} className="vacancy">
                    –
                  </span>
                );
              return (
                <button
                  key={id}
                  onClick={() => g.pick([p])}
                  aria-label={"Inspect " + p.name}
                  className={
                    (p.no === 1 ? "keeper " : "") +
                    (side && (p.id === 103 || p.id === 111) ? "marked" : "")
                  }
                >
                  <span className="jersey">
                    <Shirt fill="currentColor" strokeWidth={1.5} />
                    <b>{p.no}</b>
                  </span>
                  <span>{surname(p)}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
function shape(m: Match, s: Team = 0) {
  const n = m.players.filter((p) => p.team === s && on(p)).length;
  return n < 11 ? n + " men" : s ? "4-4-2" : "4-3-3";
}
function Board({ g }: { g: Game }) {
  const [left, L] = useState<Team>(0),
    [right, R] = useState<Team>(1);
  return (
    <section className="board">
      <div className="panel">
        <button
          className="panel-title"
          onClick={() => L(left ? 0 : 1)}
          aria-label="Switch ratings team"
        >
          <Crest side={left} />
          {team(left)} · Player ratings <ChevronDown />
        </button>
        <Ratings g={g} side={left} />
      </div>
      <div className="panel">
        <button
          className="panel-title"
          onClick={() => R(right ? 0 : 1)}
          aria-label="Switch formation team"
        >
          <Crest side={right} />
          {team(right)} · Formation <ChevronDown />
        </button>
        <Formation side={right} g={g} />
      </div>
    </section>
  );
}
function Analysis({ m }: { m: Match }) {
  const a = m.analysis;
  return (
    <div className="analysis">
      <h3>
        Right flank <small>Since 67:24</small>
      </h3>
      <div className="figures">
        {[
          ["Shaw unmarked", a.free],
          ["Shaw receptions", a.overlaps],
          ["VAL attacks on left", a.danger],
          ["NPT counters", a.breaks],
        ].map(([t, v]) => (
          <div key={t}>
            <b>{v}</b>
            {t}
          </div>
        ))}
      </div>
      <p>
        {a.overlaps
          ? "Shaw received the ball in space " +
            a.free +
            " times from " +
            a.overlaps +
            " receptions in the attacking 39 metres."
          : "Watch for King finding Shaw outside your right back."}{" "}
        {a.coverTicks > 0
          ? "Tracking duty was active for " + clock(a.coverTicks) + "."
          : ""}
      </p>
      <p className="dim">
        A counter counts when NPT win the ball inside the first 60 metres and
        reach the final third within 12 seconds.
      </p>
      <h3>Match statistics</h3>
      <Stats m={m} />
    </div>
  );
}
function TeamList({
  g,
  side = 0,
  all = false,
}: {
  g: Game;
  side?: Team;
  all?: boolean;
}) {
  return (
    <div className="teamlist">
      {g.m.players
        .filter((p) => p.team === side && (all || on(p)))
        .map((p) => (
          <button key={p.id} onClick={() => g.pick([p])}>
            <b>{p.no}</b>
            <small>{p.role}</small>
            <span>
              {p.name} <Status p={p} />
            </span>
            <span>{on(p) ? Math.round(p.fuel) + "%" : p.status}</span>
            <Rating p={p} />
            <ChevronRight size={15} />
          </button>
        ))}
    </div>
  );
}
function Teams({ g }: { g: Game }) {
  const [side, set] = useState<Team>(0);
  return (
    <div className="teams">
      <div className="choices">
        {([0, 1] as const).map((s) => (
          <button key={s} aria-pressed={side === s} onClick={() => set(s)}>
            <Crest side={s} />
            {s ? "Vale" : "Northport"}
          </button>
        ))}
      </div>
      <TeamList g={g} side={side} all />
    </div>
  );
}
function EventTitle({ e }: { e: Event }) {
  return (
    <>
      {e.kind === "yellow" ? (
        <>
          <Card /> Yellow card
        </>
      ) : e.kind === "red" ? (
        <>
          <Card red />
          {e.detail.startsWith("Second") ? "Second yellow" : "Red card"}
        </>
      ) : e.kind === "goal" ? (
        <>GOAL</>
      ) : (
        e.title
      )}
    </>
  );
}
function Ribbon({ g }: { g: Game }) {
  const { m, incident: e, clip, opening } = g;
  const item = g.clips.find((c) => c.event.id === e.id);
  if (clip)
    return (
      <div className="ribbon replay">
        <RotateCcw />
        <b>Replay</b>
        <input
          type="range"
          aria-label="Replay time"
          min="0"
          max={clip.frames.length - 1}
          value={g.index}
          onChange={(ev) => g.seek(+ev.target.value)}
        />
        <button onClick={g.exitClip}>
          Back to match <X size={15} />
        </button>
      </div>
    );
  const review = m.needsReview;
  const event = g.banner && !review && e.kind !== "change" && !opening;
  const cover = m.plan.cover;
  const note =
    opening && !g.showPitch
      ? cover
        ? "Bell will track Shaw on the right."
        : "King and Shaw have left Ward two against one three times in the last 10 minutes."
      : m.line;
  const side = event ? e.side : m.side;
  return (
    <div
      className={
        "ribbon " +
        (event ? e.kind : "") +
        (review ? " red" : "") +
        (side ? " blue" : "")
      }
    >
      {g.showPitch && !g.focus && !review ? (
        <button
          className="centre"
          aria-label="Match Centre"
          onClick={() =>
            g.m.needsReview
              ? g.open("tactics")
              : g.update({ view: "Overview", mode: "Overview" })
          }
        >
          <ClipboardList size={18} />
        </button>
      ) : opening ? (
        <MessageSquare />
      ) : (
        <Crest side={review ? 0 : side} />
      )}
      {opening && !g.showPitch && <time>67′</time>}
      <button
        className="news"
        onClick={() =>
          event && e.actor && ["goal", "yellow"].includes(e.kind)
            ? g.pick([player(m, e.actor)])
            : g.open("events")
        }
      >
        {review ? (
          <>
            <b>
              <Card red />{" "}
              {e.detail.startsWith("Second") ? "Second yellow" : "Red card"}
            </b>
            {e.title} sent off
          </>
        ) : event ? (
          <>
            <b>
              <EventTitle e={e} />
            </b>
            {["goal", "yellow", "red"].includes(e.kind) ? e.title + " · " : ""}
            {e.detail}
          </>
        ) : (
          note
        )}
      </button>
      {review ? (
        <button onClick={() => g.open("tactics")}>Review shape</button>
      ) : !timeLeft(m) ? (
        <button onClick={() => g.open("report")}>Report</button>
      ) : opening && !g.showPitch ? (
        <button onClick={() => g.open("review")}>
          Review <ChevronRight size={15} />
        </button>
      ) : item && event ? (
        <button onClick={() => g.showClip(item)}>
          <RotateCcw size={15} /> Replay
        </button>
      ) : (
        <button aria-label="Match commentary" onClick={() => g.open("events")}>
          <MessageSquare size={17} />
        </button>
      )}
    </div>
  );
}
function Middle({ g }: { g: Game }) {
  const { ui, showPitch, clip, m } = g;
  const visible = showPitch ? "Pitch" : ui.view;
  return (
    <main className={showPitch ? "pitchview" : ""}>
      {!g.focus && !clip && (
        <nav className="tabs">
          {(["Overview", "Pitch", "Teams", "Analysis"] as const).map((t) => (
            <button
              key={t}
              aria-pressed={visible === t}
              onClick={() =>
                g.update({
                  view: t,
                  mode:
                    t === "Overview"
                      ? "Overview"
                      : t === "Pitch"
                        ? "Full match"
                        : ui.mode,
                })
              }
            >
              {t}
            </button>
          ))}
          <button
            aria-label="Display settings"
            onClick={() => g.open("settings")}
          >
            <SlidersHorizontal size={19} />
          </button>
        </nav>
      )}
      {g.focus && (
        <div className="focusbar">
          <Crest side={0} /> NPT {g.a.score.join(" – ")} VAL <Crest side={1} />
          <time>{clock(g.a.tick)}</time>
          <button onClick={g.toggle}>{g.running ? <Pause /> : <Play />}</button>
          <button aria-label="Exit focus" onClick={() => g.focusOn(false)}>
            <Minimize />
          </button>
        </div>
      )}
      <div className="stage">
        <div
          className="keep-board"
          hidden={showPitch || ui.view !== "Overview"}
        >
          <Board g={g} />
        </div>
        {showPitch ? (
          <>
            <Pitch
              m={m}
              f={g.a}
              selected={ui.selected}
              pick={g.pick}
              labels={ui.labels}
              motion={ui.motion}
              duration={clip ? 250 : Math.max(62, 250 / g.speed)}
            />
            {!g.focus && !clip && (
              <div className="portrait-live">
                <div className="gamestrip">
                  <Brand />
                  <span>
                    {g.running ? "LIVE" : "PAUSED"} · {clock(g.a.tick)}
                  </span>
                </div>
                <Stats m={m} />
              </div>
            )}
          </>
        ) : ui.view === "Teams" ? (
          <Teams g={g} />
        ) : ui.view === "Analysis" ? (
          <Analysis m={m} />
        ) : null}
      </div>
      <Ribbon g={g} />
    </main>
  );
}
function Desk({ g }: { g: Game }) {
  const { ui, m, running, clip, watch } = g,
    playing = clip ? watch : running,
    ft = !timeLeft(m);
  const label = clip
    ? watch
      ? "Pause"
      : "Play"
    : ft
      ? "Report"
      : m.needsReview
        ? "Review"
        : running
          ? "Pause"
          : g.opening
            ? "Play"
            : "Resume";
  return (
    <aside className="desk">
      <div className="brandline">
        <Brand />
        <b className={running ? "live" : ""}>
          <i />
          {clip ? "REPLAY" : ft ? "FT" : running ? "LIVE" : "PAUSED"}
        </b>
      </div>
      <div className="playrow">
        <button className="primary" disabled={!g.ready} onClick={g.toggle}>
          {ft && !clip ? (
            <ClipboardList />
          ) : playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
          {label}
        </button>
        <button
          onClick={() => g.open("speed")}
          aria-label="Match speed"
          disabled={!!clip || ft}
        >
          {clip ? 1 : ui.speed}×
        </button>
      </div>
      {clip ? (
        <div className="rep-info">
          <History />
          <b>Replay</b>
          <span>{clip.event.title}</span>
          <button onClick={g.exitClip}>Exit replay</button>
        </div>
      ) : (
        <>
          <button className="choice" onClick={() => g.open("mode")}>
            {ui.mode}
            <ChevronDown />
          </button>
          <button className="choice system" onClick={() => g.open("tactics")}>
            <PitchIcon />
            <b>{shape(m)}</b>
            <span>{m.plan.mentality}</span>
          </button>
          <div className="actions">
            <button onClick={() => g.open("tactics")}>
              <Waypoints />
              Tactics
            </button>
            <button aria-label="Subs" onClick={() => g.open("subs")}>
              <ArrowRightLeft />
              <i>{m.queue ? "✓" : m.subs}</i>
              {m.queue ? "Queued" : "Subs"}
            </button>
            <button onClick={() => g.open("review")}>
              <SlidersHorizontal />
              Instructions
            </button>
            <button onClick={() => g.open("events")}>
              <History />
              Replays
            </button>
          </div>
          <div className="utilities">
            <button
              aria-label="Match settings"
              onClick={() => g.open("settings")}
            >
              <Settings />
            </button>
            <button aria-label="Focus on pitch" onClick={() => g.focusOn(true)}>
              <Maximize />
            </button>
            <button aria-label="More options" onClick={() => g.open("more")}>
              <Ellipsis />
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
function Switch({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button className="switch" aria-pressed={active} onClick={onClick}>
      <span>{children}</span>
      <i />
    </button>
  );
}
function Tactics({ g }: { g: Game }) {
  const { m, ui } = g,
    d = ui.draft ?? m.plan;
  const set = (v: Partial<typeof d>) => g.update({ draft: { ...d, ...v } });
  const wing = m.players.find((p) => p.role === "RW" && on(p) && !p.team);
  const rb = m.players.find((p) => p.role === "RB" && on(p) && !p.team);
  const canTrack = wing && on(player(m, 103));
  return (
    <>
      <div className="tactical">
        <Formation g={g} side={0} />
        <div>
          <h3>
            {m.needsReview
              ? "Playing with " + shape(m)
              : "Protect the right flank"}
          </h3>
          <p>
            {rb
              ? surname(rb) +
                " is at " +
                Math.round(rb.fuel) +
                "% condition" +
                (rb.booked ? " and on a yellow card." : ".")
              : "The right back position is vacant."}{" "}
            {canTrack
              ? "Tracking Shaw gives cover but leaves " +
                surname(wing) +
                " deeper on the break."
              : "The original match-up has changed."}
          </p>
          {canTrack && (
            <Switch active={d.cover} onClick={() => set({ cover: !d.cover })}>
              {surname(wing)} tracks Shaw
            </Switch>
          )}
          <Switch active={d.press} onClick={() => set({ press: !d.press })}>
            Press higher <small>Uses more energy</small>
          </Switch>
          <Switch
            active={d.compact}
            onClick={() => set({ compact: !d.compact })}
          >
            Defend narrower
          </Switch>
        </div>
      </div>
      <div className="choices">
        {(["Cautious", "Balanced", "Positive"] as const).map((t) => (
          <button
            key={t}
            onClick={() => set({ mentality: t })}
            aria-pressed={d.mentality === t}
          >
            {t}
          </button>
        ))}
      </div>
      {timeLeft(m) && (
        <footer>
          <button
            onClick={() => {
              g.update({ draft: null });
              g.open(null);
            }}
          >
            Discard
          </button>
          <button
            className="primary"
            onClick={() => {
              g.send({ type: "plan", value: d });
              if (m.needsReview) g.send({ type: "review" });
              g.update({ draft: null });
              g.open(null);
            }}
          >
            <Check /> Apply changes
          </button>
        </footer>
      )}
    </>
  );
}
function Review({ g }: { g: Game }) {
  const { m } = g;
  const rb = m.players.find((p) => !p.team && p.role === "RB" && on(p));
  const wide = m.players.find((p) => !p.team && p.role === "RW" && on(p));
  return (
    <>
      <h3>King and Shaw against {rb ? surname(rb) : "the right side"}</h3>
      <p>
        {m.plan.cover
          ? "The right winger has been asked to track Shaw."
          : "Shaw can run outside King. Dropping the right winger can stop the overlap but costs you an outlet."}
      </p>
      <div className="evidence">
        {m.events
          .filter((e) => e.kind === "chance")
          .slice(-3)
          .reverse()
          .map((e) => (
            <div key={e.id}>
              <time>{minute(e.at)}</time>
              {e.detail}
            </div>
          ))}
      </div>
      {timeLeft(m) && wide && on(player(m, 103)) && (
        <Switch
          active={m.plan.cover}
          onClick={() => {
            if (g.ui.draft)
              g.update({ draft: { ...g.ui.draft, cover: !m.plan.cover } });
            g.send({
              type: "plan",
              value: { ...m.plan, cover: !m.plan.cover },
            });
          }}
        >
          {surname(wide)} tracks Shaw
        </Switch>
      )}
      <footer>
        <button onClick={() => g.open("subs")}>
          <ArrowRightLeft /> Subs
        </button>
        <button
          className="primary"
          onClick={() => {
            g.update({ view: "Pitch", mode: "Full match" });
            g.open(null);
          }}
        >
          View pitch <ArrowRight />
        </button>
      </footer>
    </>
  );
}
function Subs({ g }: { g: Game }) {
  const { m, ui } = g;
  const starters = m.players.filter((p) => !p.team && on(p)),
    bench = m.players.filter((p) => !p.team && p.status === "bench");
  const draft = ui.subsDraft ?? m.queue;
  const out =
    starters.find((p) => p.id === draft?.out) ??
    starters.find((p) => p.role === "RB") ??
    starters[1];
  const incoming = bench.filter(
    (p) => (p.pos === "GK") === (out.role === "GK"),
  );
  const add =
    incoming.find((p) => p.id === draft?.in) ??
    incoming.find((p) => p.pos === out.role) ??
    incoming[0];
  const active = m.queue && m.queue.out === out.id && m.queue.in === add?.id;
  return (
    <>
      <p>
        {m.subs} substitutions left.{" "}
        {m.queue
          ? "Queued for the next stoppage."
          : "Changes take effect at the next stoppage."}
      </p>
      <div className="subgrid">
        <label>
          OFF
          <select
            aria-label="Player off"
            value={out.id}
            onChange={(e) =>
              g.update({ subsDraft: { out: +e.target.value, in: 0 } })
            }
          >
            {starters.map((p) => (
              <option key={p.id} value={p.id}>
                {p.no} · {p.name} · {p.role}
              </option>
            ))}
          </select>
          <b>
            {Math.round(out.fuel)}% <Status p={out} />
          </b>
        </label>
        <ArrowRightLeft />
        <label>
          ON
          <select
            aria-label="Player on"
            value={add?.id || 0}
            onChange={(e) =>
              g.update({ subsDraft: { out: out.id, in: +e.target.value } })
            }
          >
            {incoming.map((p) => (
              <option key={p.id} value={p.id}>
                {p.no} · {p.name} · {p.pos}
              </option>
            ))}
          </select>
          <b>{add ? Math.round(add.fuel) + "%" : "Unavailable"}</b>
        </label>
      </div>
      {add && out.role !== add.pos && (
        <p className="warn">
          Out of position. {surname(add)} will play at {out.role}.
        </p>
      )}
      {m.queue && (
        <p>
          Pending · {player(m, m.queue.in).name} for{" "}
          {player(m, m.queue.out).name}
        </p>
      )}
      <footer>
        {m.queue ? (
          <button
            onClick={() => {
              g.send({ type: "queue", value: null });
              g.update({ subsDraft: null });
            }}
          >
            Cancel change
          </button>
        ) : (
          <button
            onClick={() => {
              g.update({ subsDraft: null });
              g.open(null);
            }}
          >
            Cancel
          </button>
        )}
        <button
          className="primary"
          disabled={!add || !m.subs || !timeLeft(m)}
          onClick={() => {
            if (!active)
              g.send({ type: "queue", value: { out: out.id, in: add.id } });
            g.update({ subsDraft: null });
            g.open(null);
          }}
        >
          {active ? "Done" : m.queue ? "Replace change" : "Queue change"}
        </button>
      </footer>
    </>
  );
}
function Dialog({ g }: { g: Game }) {
  const { sheet, m, open, ui } = g;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current!;
    if (sheet) {
      dlg.showModal();
      dlg.scrollTop = 0;
      dlg.querySelector("section")?.scrollTo(0, 0);
    } else dlg.close();
  }, [sheet]);
  const p = player(m, ui.selected);
  const titles = {
    tactics: "Tactics",
    subs: "Substitutions",
    review: "Right flank",
    settings: "Display settings",
    more: "Match menu",
    speed: "Match speed",
    mode: "Highlight mode",
    player: p.name,
    select: "Select player",
    events: "Events & replays",
    report: "Full time",
    restart: "Restart scenario?",
    ratings: "Player ratings",
  };
  return (
    <dialog
      aria-labelledby="sheet-title"
      ref={ref}
      onCancel={() => open(null)}
      onClick={(e) => {
        if (e.target === ref.current) open(null);
      }}
    >
      {sheet && (
        <div className="sheet">
          <header>
            <h2 id="sheet-title">{titles[sheet]}</h2>
            <button onClick={() => open(null)} aria-label="Close">
              <X size={21} />
            </button>
          </header>
          <section>
            {sheet === "subs" && <Subs g={g} />}
            {sheet === "tactics" && <Tactics g={g} />}
            {sheet === "review" && <Review g={g} />}
            {sheet === "events" && (
              <>
                <p>Tap a replay icon to watch a recent incident.</p>
                <Timeline g={g} />
              </>
            )}
            {sheet === "mode" && (
              <div className="menu">
                {(
                  ["Extended", "Full match", "Key moments", "Overview"] as const
                ).map((t, i) => (
                  <button
                    key={t}
                    onClick={() => {
                      g.update({
                        mode: t,
                        view: t === "Full match" ? "Pitch" : "Overview",
                      });
                      open(null);
                    }}
                  >
                    <span>
                      {t}
                      <small>
                        {
                          [
                            "Show attacks, speed through midfield",
                            "Keep the pitch visible",
                            "Show penalty area action",
                            "Keep the Match Centre visible",
                          ][i]
                        }
                      </small>
                    </span>
                    {ui.mode === t && <Check />}
                  </button>
                ))}
              </div>
            )}
            {sheet === "speed" && (
              <>
                <p>
                  Match clock speed. Extended and Key moments run six times
                  faster between highlights.
                </p>
                <div className="choices speeds">
                  {[1, 2, 4, 8, 16, 32].map((speed) => (
                    <button
                      key={speed}
                      aria-pressed={ui.speed === speed}
                      onClick={() => {
                        g.update({ speed });
                        open(null);
                      }}
                    >
                      {speed}×
                    </button>
                  ))}
                </div>
              </>
            )}
            {sheet === "settings" && (
              <>
                <Switch
                  active={ui.labels}
                  onClick={() => g.update({ labels: !ui.labels })}
                >
                  Player names on pitch
                </Switch>
                <Switch
                  active={!ui.motion}
                  onClick={() => g.update({ motion: !ui.motion })}
                >
                  Reduce motion
                </Switch>
                <p>
                  Adaptive pause protects tactical edits. Closing a panel
                  restores your previous pause state. Leaving the app pauses
                  play.
                </p>
                <div className="menu">
                  <button onClick={() => open("more")}>
                    Match menu <ChevronRight />
                  </button>
                </div>
              </>
            )}
            {sheet === "more" && (
              <div className="menu">
                <button onClick={() => open("settings")}>
                  <Settings />
                  Display settings
                </button>
                <button onClick={() => open("events")}>
                  <History />
                  Events & replays
                </button>
                <button
                  onClick={() => {
                    g.update({ view: "Analysis" });
                    open(null);
                  }}
                >
                  <ChartNoAxesColumn />
                  Analysis
                </button>
                <button onClick={() => open("ratings")}>
                  <Users />
                  Select player
                </button>
                <button onClick={() => exportMatch(g.data)}>
                  <Download />
                  Export match record
                </button>
                <button onClick={() => open("restart")}>
                  <RotateCcw />
                  Restart scenario
                </button>
                <p>
                  O11 · V0.0.1 · Hold the Line
                  <br />
                  {g.status} on this device · Seed {m.seed}
                </p>
              </div>
            )}
            {sheet === "restart" && (
              <>
                <p>
                  A new match will replace your current checkpoint and start at
                  67:24. All events after that point will be generated again.
                </p>
                <footer>
                  <button onClick={() => open(null)}>Keep match</button>
                  <button className="primary" onClick={g.startOver}>
                    New match
                  </button>
                </footer>
              </>
            )}
            {sheet === "ratings" && <TeamList g={g} />}
            {sheet === "select" && (
              <div className="menu">
                {g.group.map((q) => (
                  <button key={q.id} onClick={() => g.pick([q])}>
                    <Crest side={q.team} />
                    {q.no} · {q.name} · {q.role}
                  </button>
                ))}
              </div>
            )}
            {sheet === "player" && (
              <>
                <h3>
                  <Crest side={p.team} /> {team(p.team)} · {p.no} {p.role}{" "}
                  <Status p={p} />
                </h3>
                <div className="figures">
                  <div>
                    <b>{Math.round(p.fuel)}%</b>Condition
                  </div>
                  <div>
                    <b>
                      <Rating p={p} />
                    </b>
                    Rating
                  </div>
                  <div>
                    <b>{p.pace}</b>Pace
                  </div>
                  <div>
                    <b>{p.tackle}</b>Tackling
                  </div>
                </div>
                <p>
                  {p.status === "red"
                    ? "Sent off"
                    : p.status === "off"
                      ? "Substituted"
                      : p.status === "bench"
                        ? "On the bench"
                        : p.booked
                          ? "On a yellow card"
                          : "On the pitch"}{" "}
                  · Technique {p.skill} · Finishing {p.finish}
                </p>
                <footer>
                  {p.team === 0 && on(p) && timeLeft(m) && (
                    <button
                      onClick={() => {
                        g.update({ subsDraft: { out: p.id, in: 0 } });
                        open("subs");
                      }}
                    >
                      <ArrowRightLeft /> Substitute
                    </button>
                  )}
                  <button
                    className="primary"
                    onClick={() => {
                      g.update({ rail: "Ratings" });
                      open(null);
                    }}
                  >
                    Done
                  </button>
                </footer>
              </>
            )}
            {sheet === "report" && (
              <>
                <h2 className="result">
                  <Crest side={0} />
                  NPT {m.stats[0].goals} – {m.stats[1].goals} VAL
                  <Crest side={1} />
                </h2>
                <p>
                  {m.stats[0].goals > m.stats[1].goals
                    ? "Northport hold on for the win."
                    : m.stats[0].goals === m.stats[1].goals
                      ? "The points are shared."
                      : "Vale turn the game around."}
                </p>
                <Analysis m={m} />
                <footer>
                  <button onClick={() => open("events")}>Events</button>
                  <button className="primary" onClick={() => open("restart")}>
                    Play again
                  </button>
                </footer>
              </>
            )}
          </section>
        </div>
      )}
    </dialog>
  );
}
function App() {
  const g = useMatch();
  const { m, ui } = g;
  const key = m.events.findLast(
    (e) => ["goal", "yellow", "red", "sub"].includes(e.kind) && e.at > START,
  );
  return (
    <div
      aria-busy={!g.ready}
      className={
        "match " + (g.focus ? "focus " : "") + (!ui.motion ? "reduced" : "")
      }
    >
      {!g.focus && <Rail g={g} />}
      <Middle g={g} />
      {!g.focus && <Desk g={g} />}
      {g.status === "Unsaved" && (
        <button className="failure" onClick={() => exportMatch(g.data)}>
          <TriangleAlert size={16} /> Save failed · Export match
        </button>
      )}
      {g.error && (
        <div role="alert" className="failure">
          {g.error}
        </div>
      )}
      <Dialog g={g} />
      <span aria-live="polite" className="sr">
        {key &&
          minute(key.at) + " " + key.kind + " " + key.title + " " + key.detail}
      </span>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
