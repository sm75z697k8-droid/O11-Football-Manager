import {
  type Clip,
  type Control,
  type Frame,
  type Match,
  frame,
  timeLeft,
} from "./model.ts";
import { command, step } from "./engine.ts";
let match: Match;
let history: Frame[] = [];
let epoch = 0;
type Request = { epoch: number } & (
  { type: "load"; value: Match } | { type: "advance"; ticks: number } | Control
);
self.onmessage = ({ data: c }: MessageEvent<Request>) => {
  const clips: Clip[] = [];
  if (c.type === "load") {
    match = c.value;
    epoch = c.epoch;
    history = [frame(match)];
  } else if (c.epoch !== epoch) return;
  else if (c.type === "advance") {
    for (let i = 0; i < c.ticks && timeLeft(match) && !match.needsReview; i++) {
      const count = match.events.length;
      step(match);
      const now = frame(match);
      if (history.length >= 40) history.shift();
      history.push(now);
      for (const event of match.events.slice(count)) {
        if (["goal", "yellow", "red", "shot", "chance"].includes(event.kind)) {
          const frames = history.slice();
          // The restart changes possession immediately. Finish the replay at the goal line.
          if (event.kind === "goal") {
            const before = history.at(-2)!;
            frames[frames.length - 1] = {
              ...before,
              ball: {
                x: event.side ? 0 : 105,
                y: Math.max(30.5, Math.min(37.5, before.ball.y)),
              },
              tick: now.tick,
              score: now.score,
            };
          }
          clips.push({ event, frames });
        }
      }
    }
  } else command(match, c);
  self.postMessage({ epoch, m: match, clips, advanced: c.type === "advance" });
};
