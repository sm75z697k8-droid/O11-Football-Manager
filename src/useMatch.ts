import { useEffect, useRef, useState } from "react";
import {
  type Control,
  type Match,
  type Save,
  type Clip,
  type UI,
  type Player,
  defaultUI,
  scenario,
  timeLeft,
  frame,
  START,
} from "./model.ts";
import { read, write } from "./storage.ts";
export type Sheet =
  | "tactics"
  | "subs"
  | "review"
  | "settings"
  | "more"
  | "speed"
  | "mode"
  | "player"
  | "select"
  | "events"
  | "report"
  | "restart"
  | "ratings"
  | null;
function fresh(): Save {
  return {
    m: scenario(crypto.getRandomValues(new Uint32Array(1))[0]),
    ui: defaultUI(),
    clips: [],
  };
}
export function useMatch() {
  const [data, set] = useState(fresh),
    { m, ui, clips } = data;
  const [status, setStatus] = useState<
    "Opening" | "Saving" | "Saved" | "Unsaved"
  >("Opening");
  const [run, play] = useState(false),
    [sheet, open] = useState<Sheet>(null);
  const [group, setGroup] = useState<Player[]>([]);
  const [clip, replay] = useState<Clip | null>(null),
    [index, seek] = useState(0),
    [watch, roll] = useState(false);
  const [ready, enable] = useState(false),
    [error, setError] = useState("");
  const worker = useRef<Worker | null>(null),
    epoch = useRef(0),
    busy = useRef(false),
    latest = useRef(data);
  const persisted = useRef({ last: 0, id: 0 });
  const [focus, focusOn] = useState(false);
  function checkpoint(s: Save) {
    if (!epoch.current) return;
    const key = ++persisted.current.id;
    persisted.current.last = s.m.tick;
    setStatus("Saving");
    write(s)
      .then(() => {
        if (key === persisted.current.id) setStatus("Saved");
      })
      .catch(() => {
        if (key === persisted.current.id) setStatus("Unsaved");
      });
  }
  function update(patch: Partial<UI>) {
    const s = latest.current;
    const next = { ...s, ui: { ...s.ui, ...patch } };
    latest.current = next;
    set(next);
    checkpoint(next);
  }
  function load(s: Save) {
    latest.current = s;
    set(s);
    busy.current = false;
    worker.current?.postMessage({
      type: "load",
      epoch: ++epoch.current,
      value: s.m,
    });
  }
  function startOver() {
    const s = fresh();
    s.ui.motion = ui.motion;
    s.ui.labels = ui.labels;
    replay(null);
    roll(false);
    focusOn(false);
    play(false);
    open(null);
    load(s);
    checkpoint(s);
  }
  function send(c: Control) {
    worker.current?.postMessage({ ...c, epoch: epoch.current });
  }
  useEffect(() => {
    const w = new Worker(new URL("./simulation.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = w;
    w.onerror = () => {
      play(false);
      setError("Match engine stopped. Reload to recover your latest save.");
    };
    w.onmessage = ({
      data: msg,
    }: {
      data: { m: Match; epoch: number; clips: Clip[]; advanced: boolean };
    }) => {
      if (msg.epoch !== epoch.current) return;
      if (msg.advanced) busy.current = false;
      const old = latest.current,
        next = msg.m;
      let prefs = old.ui;
      if (
        old.m.queue &&
        !next.queue &&
        old.m.queue.out === prefs.selected &&
        next.players.some((p) => p.id === old.m.queue?.in && p.status === "on")
      ) {
        prefs = { ...prefs, selected: old.m.queue.in };
      }
      const value = {
        m: next,
        ui: prefs,
        clips: msg.clips.length
          ? [...old.clips, ...msg.clips].slice(-8)
          : old.clips,
      };
      latest.current = value;
      set(value);
      enable(true);
      if (
        !msg.advanced ||
        document.hidden ||
        next.events.length > old.m.events.length ||
        next.tick - persisted.current.last >= 80
      )
        checkpoint(value);
      if (!timeLeft(next) || next.needsReview) {
        play(false);
        focusOn(false);
        replay(null);
        roll(false);
      }
      if (!timeLeft(next) && timeLeft(old.m)) open("report");
    };
    read()
      .then((s) => {
        if (worker.current === w) load(s ?? latest.current);
      })
      .catch(() => {
        if (worker.current === w) {
          setStatus("Unsaved");
          load(latest.current);
        }
      });
    const hide = () => {
      if (document.hidden) {
        play(false);
        roll(false);
        if (epoch.current) checkpoint(latest.current);
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      w.terminate();
      worker.current = null;
    };
  }, []);
  const running =
    ready && run && !sheet && !clip && !m.needsReview && timeLeft(m) && !error;
  const danger = m.tick < m.restart || m.ball.x < 34 || m.ball.x > 71;
  const highlight =
    ui.mode === "Extended"
      ? danger && (m.tick >= m.restart || m.tick - m.lineAt < 14)
      : ui.mode === "Key moments" &&
        (((m.ball.x < 18 || m.ball.x > 87) && m.tick >= m.restart) ||
          m.tick - (m.events.at(-1)?.at ?? 0) < 14);
  const showPitch =
    !!clip ||
    focus ||
    m.needsReview ||
    ui.view === "Pitch" ||
    (ui.view === "Overview" && (running || m.tick > START) && highlight);
  const speed =
    ui.speed *
    (running && ui.view === "Overview" && ui.mode !== "Overview" && !highlight
      ? 6
      : 1);
  useEffect(() => {
    if (!running) {
      if (ready) checkpoint(latest.current);
      return;
    }
    const id = setInterval(
      () => {
        if (!busy.current && !document.hidden) {
          busy.current = true;
          worker.current?.postMessage({
            epoch: epoch.current,
            type: "advance",
            ticks: Math.max(1, Math.round(speed / 4)),
          });
        }
      },
      Math.max(62.5, 250 / speed),
    );
    return () => clearInterval(id);
  }, [running, speed, ready]);
  useEffect(() => {
    if (!clip || !watch) return;
    const id = setInterval(
      () => seek((i) => Math.min(i + 1, clip.frames.length - 1)),
      250,
    );
    return () => clearInterval(id);
  }, [clip, watch]);
  useEffect(() => {
    if (clip && index >= clip.frames.length - 1) roll(false);
  }, [clip, index]);
  function showClip(c: Clip) {
    open(null);
    replay(c);
    seek(0);
    roll(true);
  }
  function exitClip() {
    roll(false);
    replay(null);
    seek(0);
  }
  function pick(group: Player[]) {
    if (clip || !group.length) return;
    if (group.length === 1) {
      update({
        selected: group[0].id,
        rail: group[0].team ? latest.current.ui.rail : "Ratings",
      });
      open("player");
    } else {
      setGroup(group);
      open("select");
    }
  }
  function toggle() {
    if (!clip && m.needsReview) {
      open("tactics");
      return;
    }
    if (!clip && !timeLeft(m)) {
      open("report");
      return;
    }
    if (clip) {
      if (index === clip.frames.length - 1) seek(0);
      roll(!watch);
    } else play(!run);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sheet) {
        if (clip) exitClip();
        else if (focus) focusOn(false);
      }
      if (
        e.code === "Space" &&
        !sheet &&
        !["BUTTON", "INPUT", "SELECT"].includes(
          (e.target as HTMLElement).tagName,
        )
      ) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const a = clip?.frames[index] ?? frame(m);
  const latestEvent = m.events.at(-1)!;
  const incident =
    clip?.event ??
    (m.needsReview
      ? (m.events.findLast((e) => e.kind === "red" && !e.side) ?? latestEvent)
      : latestEvent.kind === "sub"
        ? (m.events.findLast(
            (e) =>
              e.at === latestEvent.at &&
              ["red", "yellow", "goal"].includes(e.kind),
          ) ?? latestEvent)
        : latestEvent);
  const banner =
    clip || m.needsReview || m.tick - incident.at < 32 || !timeLeft(m);
  return {
    data,
    m,
    ui,
    clips,
    ready,
    status,
    run,
    running,
    play,
    sheet,
    open,
    update,
    send,
    startOver,
    error,
    focus,
    focusOn,
    group,
    pick,
    clip,
    showClip,
    exitClip,
    watch,
    seek,
    index,
    toggle,
    showPitch,
    speed,
    a,
    incident,
    banner,
    opening: m.tick === START,
  };
}
export type Game = ReturnType<typeof useMatch>;
