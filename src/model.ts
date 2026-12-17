export type Team = 0 | 1;
export type Point = { x: number; y: number };
export type Player = Point & {
  id: number;
  team: Team;
  no: number;
  name: string;
  pos: string;
  role: string;
  status: "on" | "off" | "bench" | "red";
  home: Point;
  fuel: number;
  rating: number;
  booked: boolean;
  pace: number;
  skill: number;
  tackle: number;
  finish: number;
  entered: number;
};
export type Plan = {
  cover: boolean;
  mentality: "Cautious" | "Balanced" | "Positive";
  press: boolean;
  compact: boolean;
};
export type EventKind =
  | "goal"
  | "yellow"
  | "red"
  | "sub"
  | "shot"
  | "chance"
  | "start"
  | "change"
  | "end"
  | "foul";
export type Event = {
  id: number;
  at: number;
  kind: EventKind;
  side: Team;
  title: string;
  detail: string;
  actor?: number;
};
export type Frame = {
  tick: number;
  ball: Point;
  men: (Point & { id: number; team: Team; no: number; booked: boolean })[];
  owner: number;
  score: number[];
};
export type Clip = { event: Event; frames: Frame[] };
type Flight = {
  to: Point;
  from: Point;
  start: number;
  end: number;
  receiver: number;
  outcome: "pass" | "goal" | "save" | "miss" | "out";
  xg: number;
};
export type Match = {
  version: 1;
  seed: number;
  rng: number;
  tick: number;
  end: number;
  players: Player[];
  owner: number;
  ball: Point;
  flight: Flight | null;
  decide: number;
  last: number;
  lastChange: number;
  segment: number;
  restart: number;
  side: Team;
  plan: Plan;
  queue: { out: number; in: number } | null;
  subs: number;
  needsReview: boolean;
  stats: {
    goals: number;
    poss: number;
    shots: number;
    target: number;
    xg: number;
    fouls: number;
  }[];
  analysis: {
    free: number;
    breaks: number;
    danger: number;
    overlaps: number;
    crosses: number;
    coverTicks: number;
  };
  events: Event[];
  line: string;
  lineAt: number;
  attack: number;
  transition: boolean;
  watched: boolean;
};
export type Control =
  | { type: "plan"; value: Plan }
  | { type: "queue"; value: Match["queue"] }
  | { type: "review" };
export type View = "Overview" | "Pitch" | "Analysis" | "Teams";
export type Mode = "Extended" | "Full match" | "Key moments" | "Overview";
export type UI = {
  view: View;
  mode: Mode;
  selected: number;
  speed: number;
  rail: "Stats" | "Ratings" | "Events";
  draft: Plan | null;
  subsDraft: NonNullable<Match["queue"]> | null;
  motion: boolean;
  labels: boolean;
};
export type Save = { m: Match; ui: UI; clips: Clip[] };
export const START = 4044 * 4;
export const team = (side: Team) => (side ? "VAL" : "NPT");
export const on = (p: Player) => p.status === "on";
export const player = (m: Match, id: number) =>
  m.players.find((p) => p.id === id)!;
export const surname = (p: Player) => p.name.split(" ").slice(-1)[0];
export const clock = (tick: number) =>
  [Math.floor(tick / 240), Math.floor(tick / 4) % 60]
    .map((x) => ("0" + x).slice(-2))
    .join(":");
export const minute = (tick: number) => Math.floor(tick / 240) + 1 + "′";
export const timeLeft = (m: Match) => m.tick < m.end;
export const frame = (m: Match): Frame => ({
  tick: m.tick,
  owner: m.owner,
  men: m.players
    .filter(on)
    .map(({ id, no, team, x, y, booked }) => ({ id, no, team, x, y, booked })),
  ball: { ...m.ball },
  score: m.stats.map((s) => s.goals),
});
export const defaultUI = (): UI => ({
  view: "Overview",
  mode: "Extended",
  selected: 2,
  speed: 1,
  rail: "Stats",
  draft: null,
  subsDraft: null,
  motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  labels: true,
});
const squads: [number, string, string, number, number, number, number][][] = [
  [
    [1, "A. Cross", "GK", 94, 7.1, 4, 34],
    [2, "J. Ward", "RB", 61, 6.2, 18, 52],
    [4, "T. Cole", "CB", 83, 7, 17, 25],
    [5, "L. Evans", "CB", 79, 6.9, 17, 39],
    [3, "M. Reed", "LB", 76, 7.2, 18, 13],
    [6, "H. Costa", "DM", 72, 7, 32, 21],
    [8, "R. Silva", "CM", 74, 7.6, 36, 30],
    [10, "L. Price", "CM", 69, 6.8, 37, 41],
    [7, "D. Bell", "RW", 66, 6.6, 57, 51],
    [9, "D. Hayes", "ST", 78, 8.1, 64, 32],
    [11, "S. Clarke", "LW", 71, 7.3, 53, 14],
    [16, "R. Hall", "RB", 98, 0, 0, 0],
    [14, "B. Lane", "CM", 97, 0, 0, 0],
    [18, "I. Mason", "RW", 96, 0, 0, 0],
    [12, "J. Park", "CB", 95, 0, 0, 0],
    [19, "C. Blake", "ST", 96, 0, 0, 0],
    [15, "D. Brook", "LB", 94, 0, 0, 0],
    [13, "O. Walsh", "GK", 99, 0, 0, 0],
  ],
  [
    [1, "O. Hart", "GK", 96, 6.5, 102, 33],
    [2, "N. Wood", "RB", 71, 6.7, 87, 12],
    [5, "D. Hill", "CB", 75, 6.4, 88, 26],
    [4, "B. Ross", "CB", 77, 6.8, 87, 42],
    [3, "A. Shaw", "LB", 81, 7.4, 31, 60],
    [7, "R. West", "RM", 68, 6.6, 73, 35],
    [6, "F. Dunn", "CM", 77, 7.1, 70, 47],
    [8, "T. Cook", "CM", 74, 6.9, 67, 20],
    [11, "M. King", "LM", 82, 7.8, 32, 48],
    [9, "E. Fox", "ST", 73, 7.1, 25, 23],
    [10, "S. Reid", "ST", 74, 6.8, 26, 37],
  ],
];
export function scenario(seed: number): Match {
  const players = squads.flatMap((s, side) =>
    s.map(([no, name, pos, fuel, rating, x, y], i): Player => {
      const wide = /W|[LR][BM]/.test(pos),
        back = pos.endsWith("B"),
        gk = pos === "GK";
      const lane =
        pos[0] === "R"
          ? 57
          : pos[0] === "L"
            ? 11
            : pos === "ST" && !side
              ? 34
              : pos === "DM"
                ? 34
                : i % 2
                  ? 43
                  : 25;
      const depth = gk
        ? 4
        : back
          ? 28
          : pos === "DM"
            ? 39
            : wide
              ? side
                ? 55
                : 64
              : pos === "ST"
                ? 72
                : 50;
      const skill = rating === 0 ? 71 : Math.round(55 + (rating - 5) * 9);
      return {
        id: side * 100 + no,
        no,
        name,
        pos,
        role: pos,
        team: side as Team,
        status: i < 11 ? "on" : "bench",
        x,
        y,
        fuel,
        rating,
        entered: 0,
        booked: !side && no === 2,
        home: { x: side ? 105 - depth : depth, y: side ? 68 - lane : lane },
        skill,
        pace: wide ? 84 : back ? 69 : 75,
        tackle: back || pos === "DM" ? 81 : pos === "CM" ? 69 : 48,
        finish: pos === "ST" ? 84 : wide ? 73 : back ? 48 : 66,
      };
    }),
  );
  const history: [number, EventKind, Team, string, string, number][] = [
    [13, "goal", 0, "D. Hayes", "R. Silva with the through ball", 9],
    [36, "goal", 1, "E. Fox", "M. King crosses from the left", 109],
    [49, "yellow", 0, "J. Ward", "Late challenge on King", 2],
    [55, "goal", 0, "S. Clarke", "Finish at the far post", 11],
    [
      59,
      "chance",
      1,
      "Shaw gets beyond Ward",
      "King slips the ball outside. Cole clears.",
      103,
    ],
    [
      63,
      "chance",
      1,
      "King isolates Ward",
      "Shaw draws Ward wide. Cross saves.",
      111,
    ],
    [
      66,
      "chance",
      1,
      "Two against one",
      "King finds Shaw on the overlap again.",
      103,
    ],
  ];
  return {
    version: 1,
    seed,
    rng: seed || 1,
    tick: START,
    end: 93 * 240,
    players,
    owner: 111,
    ball: { x: 31, y: 48 },
    flight: null,
    decide: START + 9,
    last: 0,
    lastChange: START,
    segment: 1,
    restart: 0,
    side: 1,
    plan: { cover: false, mentality: "Positive", press: false, compact: false },
    queue: null,
    subs: 3,
    needsReview: false,
    stats: [
      { goals: 2, poss: 9059, shots: 12, target: 5, xg: 1.74, fouls: 7 },
      { goals: 1, poss: 7117, shots: 8, target: 3, xg: 0.86, fouls: 6 },
    ],
    analysis: {
      free: 0,
      breaks: 0,
      danger: 0,
      overlaps: 0,
      crosses: 0,
      coverTicks: 0,
    },
    events: history.map(([min, kind, side, title, detail, actor], i) => ({
      id: i + 1,
      at: min * 240 - 36,
      kind,
      side,
      title,
      detail,
      actor,
    })),
    line: "King waits for Shaw to overlap.",
    lineAt: START,
    attack: 0,
    transition: false,
    watched: false,
  };
}
