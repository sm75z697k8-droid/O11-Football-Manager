import { useEffect, useRef } from "react";
import {
  type Frame,
  type Match,
  type Player,
  player,
  surname,
} from "./model.ts";

type C = CanvasRenderingContext2D;
function scale(w: number, h: number) {
  const s = Math.min(w / 114, h / 77);
  return { s, l: (w - 105 * s) / 2, t: (h - 68 * s) / 2 };
}
function circle(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
function stadium(w: number, h: number, dpr: number) {
  const layer = document.createElement("canvas");
  layer.width = w * dpr;
  layer.height = h * dpr;
  const c = layer.getContext("2d")!;
  const { l, t, s } = scale(w, h);
  c.scale(dpr, dpr);
  c.fillStyle = "#0b1115";
  c.fillRect(0, 0, w, h);
  let seed = 41;
  const rnd = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Build one static texture per viewport, independent of the match random stream.
  for (let j = 0; j < w * h * 0.35; j++) {
    const x = rnd() * w,
      y = rnd() * h;
    if (
      x > l - 3 * s &&
      x < w - l + 3 * s &&
      y > t - 2 * s &&
      y < h - t + 2 * s
    )
      continue;
    c.fillStyle = [
      "#203145",
      "#37414a",
      "#111c22",
      "#292426",
      "#11151c",
      "#774947",
      "#395368",
    ][Math.floor(rnd() * 7)];
    c.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  c.translate(l, t);
  c.scale(s, s);
  c.fillStyle = "#0c3517";
  c.fillRect(-4, -1.2, 113, 70.4);
  for (let i = 0; i < 14; i++) {
    c.fillStyle = i % 2 ? "#235e0a" : "#2a6a0d";
    c.fillRect(i * 7.5, -1, 7.53, 70);
  }
  const grad = c.createRadialGradient(50, 33, 4, 52, 34, 67);
  grad.addColorStop(0, "#74b32120");
  grad.addColorStop(0.6, "#4a910805");
  grad.addColorStop(1, "#03190058");
  c.fillStyle = grad;
  c.fillRect(0, -1, 105, 70);
  for (let j = 0; j < 48000; j++) {
    c.fillStyle = rnd() < 0.5 ? "#d4f19013" : "#081d0022";
    c.fillRect(
      rnd() * 105,
      rnd() * 70 - 1,
      0.12 + rnd() * 0.25,
      0.07 + rnd() * 0.17,
    );
  }
  c.lineWidth = 0.21;
  c.strokeStyle = "#f5ffedee";
  c.strokeRect(0, 0, 105, 68);
  c.beginPath();
  c.moveTo(52.5, 0);
  c.lineTo(52.5, 68);
  c.stroke();
  c.beginPath();
  c.arc(52.5, 34, 9.15, 0, Math.PI * 2);
  c.stroke();
  circle(c, 52.5, 34, 0.27, "#fff");
  for (const right of [false, true]) {
    c.save();
    if (right) {
      c.translate(105, 0);
      c.scale(-1, 1);
    }
    c.strokeRect(0, 13.84, 16.5, 40.32);
    c.strokeRect(0, 24.84, 5.5, 18.32);
    c.beginPath();
    c.arc(11, 34, 9.15, -0.926, 0.926);
    c.stroke();
    circle(c, 11, 34, 0.32, "#fff");
    c.fillStyle = "#111a18a0";
    c.fillRect(-3, 30.34, 3, 7.32);
    c.strokeRect(-3.05, 30.34, 3, 7.32);
    c.save();
    c.lineWidth = 0.08;
    c.strokeStyle = "#fff9";
    for (let x = -3; x < 0; x += 0.4) c.strokeRect(x, 30.34, 0.38, 7.32);
    for (let y = 30.34; y < 37.4; y += 0.48) c.strokeRect(-3, y, 3, 0.46);
    c.restore();
    for (const bottom of [false, true]) {
      c.save();
      if (bottom) {
        c.translate(0, 68);
        c.scale(1, -1);
      }
      c.beginPath();
      c.arc(0, 0, 1.45, 0, Math.PI / 2);
      c.stroke();
      c.fillStyle = "#ed2036";
      c.beginPath();
      c.moveTo(-0.1, -1.3);
      c.lineTo(1.6, -0.6);
      c.lineTo(-0.1, 0.05);
      c.fill();
      c.restore();
    }
    c.restore();
  }
  for (const y of [-3.1, 69.15]) {
    c.fillStyle = "#10181c";
    c.fillRect(-3, y, 111, 2);
    c.fillStyle = "#eeeff0";
    c.font = "italic 900 1.55px sans-serif";
    c.textAlign = "center";
    for (const x of [9, 26, 78, 95]) c.fillText("O11", x, y + 1.5);
    for (const x of [44, 60]) {
      c.fillStyle = "#465156";
      c.fillRect(x - 4, y - 0.35, 8, 2.7);
      c.fillStyle = "#151b21";
      c.fillRect(x - 3.84, y - 0.23, 7.68, 2.41);
      for (let k = -3; k <= 3; k++) {
        circle(c, x + k, y + 0.5, 0.36, x === 44 ? "#d21224" : "#45b6ee");
        circle(c, x + k, y + 1.52, 0.36, x === 44 ? "#ae111c" : "#358dc1");
      }
    }
  }
  return layer;
}
type Props = {
  f: Frame;
  m: Match;
  selected: number;
  motion: boolean;
  labels: boolean;
  pick: (p: Player[]) => void;
  duration: number;
};
export function Pitch(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef(props);
  const update = useRef<(p: Props) => void>(() => {});
  useEffect(() => {
    const el = ref.current!,
      c = el.getContext("2d")!;
    let w = 0,
      h = 0,
      base: HTMLCanvasElement,
      dpr = 1,
      raf = 0;
    let last = state.current.f,
      now = last,
      began = 0,
      duration = 0;
    function resize() {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return;
      w = b.width;
      h = b.height;
      dpr = Math.min(3, devicePixelRatio || 1);
      el.width = w * dpr;
      el.height = h * dpr;
      base = stadium(w, h, dpr);
      paint(performance.now());
    }
    function paint(time: number) {
      cancelAnimationFrame(raf);
      if (!base) return;
      const { s, l, t } = scale(w, h),
        { m, selected, labels } = state.current;
      const r = Math.min(20, Math.max(7.5, 2.02 * s));
      const ratio = duration
        ? Math.min(1, Math.max(0, (time - began) / duration))
        : 1;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.drawImage(base, 0, 0, w, h);
      c.textAlign = "center";
      c.textBaseline = "middle";
      const markers = now.men.map((p) => {
        const a = last.men.find((a) => a.id === p.id) ?? p;
        return {
          ...p,
          x: l + s * (a.x + (p.x - a.x) * ratio),
          y: t + s * (a.y + (p.y - a.y) * ratio),
        };
      });
      for (const p of markers) {
        const { x, y } = p;
        if (p.id === selected || p.id === now.owner) {
          circle(c, x, y, r + 3, p.id === selected ? "#ffd055" : "#fff");
          circle(c, x, y, r + 1.4, "#14330c");
        }
        const g = c.createLinearGradient(x, y - r, x, y + r),
          kit = p.team
            ? p.no === 1
              ? ["#dc8eff", "#8120bf"]
              : ["#83ddff", "#34b0f5"]
            : p.no === 1
              ? ["#ffeb66", "#ebb700"]
              : ["#fd2435", "#b10013"];
        g.addColorStop(0, kit[0]);
        g.addColorStop(1, kit[1]);
        c.shadowColor = "#000a";
        c.shadowBlur = r * 0.42;
        c.shadowOffsetY = 2 * dpr;
        c.beginPath();
        c.arc(x, y, r, 0, 2 * Math.PI);
        c.fillStyle = g;
        c.fill();
        c.shadowColor = "transparent";
        c.strokeStyle = "#ffffffae";
        c.lineWidth = 0.8;
        c.stroke();
        c.fillStyle = p.team === (p.no === 1 ? 0 : 1) ? "#051720" : "#fff";
        c.font = "800 " + r * 1.15 + "px Inter, sans-serif";
        c.fillText(String(p.no), x, y + 0.7);
      }
      const bx = l + (last.ball.x + (now.ball.x - last.ball.x) * ratio) * s,
        by = t + (last.ball.y + (now.ball.y - last.ball.y) * ratio) * s;
      const owner = markers.find((p) => p.id === now.owner)!;
      const byFoot = Math.hypot(owner.x - bx, owner.y - by) < r + 3;
      const x = byFoot ? owner.x + (owner.team ? -1 : 1) * (r + 5) : bx,
        br = r * 0.47;
      circle(c, x, by + 1, br + 1, "#0e190eaa");
      circle(c, x, by, br, "white");
      circle(c, x, by, br * 0.41, "#15161c");
      for (let a = 0; a < 6; a++)
        circle(
          c,
          x + Math.cos(a * 1.047) * br * 0.81,
          by + Math.sin(a * 1.047) * br * 0.81,
          br * 0.2,
          "#34343a",
        );
      const placed: { x: number; y: number; width: number }[] = [];
      for (const id of new Set([
        selected,
        ...(labels ? [now.owner, ...(now.owner === 111 ? [103] : [])] : []),
      ])) {
        const p = markers.find((q) => q.id === id);
        if (!p) continue;
        const name = surname(player(m, id)),
          fs = Math.max(10, r * 0.96);
        c.font = "700 " + fs + "px Inter,sans-serif";
        const width = c.measureText(name).width + 9 + (p.booked ? 8 : 0),
          lx = Math.min(w - width - 2, Math.max(2, p.x - width / 2));
        let ly = p.y + r + 4;
        const collides = (y: number) =>
          placed.some(
            (a) =>
              Math.abs(a.y - y) < fs + 6 &&
              a.x < lx + width &&
              lx < a.x + a.width,
          );
        if (ly + fs + 5 > h || collides(ly)) ly = p.y - r - fs - 9;
        if (collides(ly) || ly < 0) continue;
        placed.push({ x: lx, y: ly, width });
        c.fillStyle = "#061008ec";
        c.beginPath();
        c.roundRect(lx, ly, width, fs + 5, 3);
        c.fill();
        c.fillStyle = "white";
        c.fillText(name, lx + width / 2 - (p.booked ? 4 : 0), ly + fs / 2 + 3);
        if (p.booked) {
          c.fillStyle = "#ffd42b";
          c.fillRect(lx + width - 9, ly + 3, 6, fs - 1);
        }
      }
      if (ratio < 1) raf = requestAnimationFrame(paint);
    }
    update.current = (p) => {
      last = now;
      now = p.f;
      began = performance.now();
      duration =
        p.motion && now.tick > last.tick && now.tick - last.tick <= 6
          ? p.duration
          : 0;
      paint(began);
    };
    const ob = new ResizeObserver(resize);
    ob.observe(el);
    resize();
    return () => {
      ob.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => {
    state.current = props;
    update.current(props);
  }, [props.f.tick, props.selected, props.labels, props.motion]);
  return (
    <canvas
      aria-label="Live pitch. Use Teams to select a player by name."
      ref={ref}
      onClick={(e) => {
        const b = e.currentTarget.getBoundingClientRect(),
          { s, l, t } = scale(b.width, b.height);
        const a = props.f.men
          .map((p) => ({
            p,
            d: Math.hypot(
              e.clientX - b.left - l - p.x * s,
              e.clientY - b.top - t - p.y * s,
            ),
          }))
          .filter((q) => q.d < Math.max(22, s * 2.5))
          .sort((a, b) => a.d - b.d);
        if (a.length) props.pick(a.map((q) => player(props.m, q.p.id)));
      }}
    />
  );
}
