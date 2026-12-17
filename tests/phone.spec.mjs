import { test, expect } from "@playwright/test";
const tap = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const clock = (p) => p.locator(".clock time");
async function state(p) {
  return p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const q = indexedDB.open("o11-hold-the-line");
        q.onsuccess = () => {
          const db = q.result;
          const r = db.transaction("slots").objectStore("slots").get(0);
          r.onsuccess = () => {
            resolve(r.result);
            db.close();
          };
          r.onerror = reject;
        };
        q.onerror = reject;
      }),
  );
}
test.beforeEach(async ({ page: p }) => {
  await p.addInitScript(() => {
    const original = crypto.getRandomValues.bind(crypto);
    let first = true;
    crypto.getRandomValues = (a) => {
      if (first && a instanceof Uint32Array && a.length === 1) {
        first = false;
        a[0] = 34;
        return a;
      }
      return original(a);
    };
  });
  await p.goto("/");
  await expect(p.locator(".playrow button").first()).toBeEnabled();
});
test("layouts, roster selection, accessibility and rotation", async ({
  page: p,
}) => {
  for (const [width, height] of [
    [740, 320],
    [852, 393],
    [932, 430],
    [393, 852],
    [375, 667],
  ]) {
    await p.setViewportSize({ width, height });
    await expect(p.locator(".board .rows button")).toHaveCount(11);
    const overflow = await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          ".desk button,.tabs button,.ribbon button,.panel-title",
        ),
      )
        .filter((el) => el.offsetWidth && el.scrollWidth > el.clientWidth + 3)
        .map((el) => el.innerText),
    );
    expect(overflow).toEqual([]);
    const scoresFit = await p.evaluate(() => {
      const rail = document.querySelector(".rail").getBoundingClientRect();
      return [...document.querySelectorAll(".score")].every((s) => {
        const [crest, code, digit] = [...s.children].map((c) =>
          c.getBoundingClientRect(),
        );
        return (
          crest.left >= rail.left &&
          crest.right <= code.left &&
          code.right <= digit.left + 1 &&
          digit.right <= rail.right
        );
      });
    });
    expect(scoresFit, "score bounds at " + width).toBe(true);
  }
  await tap(p, "Teams");
  await p.locator(".teamlist button").filter({ hasText: "Ward" }).click();
  await expect(p.locator("dialog")).toContainText("yellow card");
  await tap(p, "Substitute");
  await expect(p.locator("select").first()).toHaveValue("2");
  await p.setViewportSize({ width: 852, height: 393 });
  await tap(p, "Cancel");
  await tap(p, "Display settings");
  await tap(p, "Reduce motion");
  await p.keyboard.press("Escape");
  await tap(p, "Overview");
  await p
    .locator(".board .rows button")
    .nth(1)
    .locator("span")
    .nth(2)
    .evaluate((el) => (el.innerText = "Ward-Leicester-Wilkinson"));
  await expect(p.locator(".board .rows button").nth(1)).toHaveAccessibleName(
    /Ward/,
  );
  await p.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await tap(p, "Teams");
  await expect(p.locator(".teamlist button").nth(1)).toContainText("Ward");
  await p.locator(".teamlist button").nth(1).click();
  await expect(p.locator("dialog")).toContainText("J. Ward");
});
test("pause, apply cover, rotate, restore draft, queue and cancel", async ({
  page: p,
}) => {
  await tap(p, "Review");
  await tap(p, "Bell tracks Shaw");
  await expect.poll(async () => (await state(p))?.m.plan.cover).toBe(true);
  await tap(p, "View pitch");
  await tap(p, "Play");
  await expect(clock(p)).not.toHaveText("67:24");
  await tap(p, "Tactics");
  await p.locator("button.switch").nth(1).click();
  await p.setViewportSize({ width: 393, height: 852 });
  await expect.poll(async () => (await state(p))?.ui.draft?.press).toBe(true);
  await p.reload();
  await expect(p.locator(".playrow button").first()).toHaveText("Resume");
  await tap(p, "Tactics");
  await expect(p.locator("button.switch").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await tap(p, "Apply changes");
  await tap(p, "Subs");
  await tap(p, "Queue change");
  await expect
    .poll(async () => (await state(p)).m.queue)
    .toEqual({ out: 2, in: 16 });
  await tap(p, "Subs");
  await tap(p, "Cancel change");
  await expect.poll(async () => (await state(p)).m.queue).toBe(null);
  await tap(p, "Cancel");
  await expect(p.locator(".playrow button").first()).toHaveText("Resume");
});
test("the live pitch animates and pause gives immediate feedback", async ({
  page: p,
}, info) => {
  await tap(p, "Pitch");
  await tap(p, "Play");
  const perf = await p.evaluate(async () => {
    let count = 0;
    const canvas = document.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const fn = ctx.drawImage;
    ctx.drawImage = function (...args) {
      count++;
      return fn.apply(this, args);
    };
    await new Promise((r) => setTimeout(r, 2200));
    const before = performance.now();
    document.querySelector(".playrow button").click();
    await new Promise((r) => requestAnimationFrame(r));
    return {
      fps: Math.round(count / 2.2),
      ms: Math.round(performance.now() - before),
    };
  });
  console.log(
    info.project.name,
    "draws/s and pause to next animation frame",
    perf,
  );
  expect(perf.fps).toBeGreaterThan(0);
  await expect(p.locator(".playrow button").first()).toHaveText("Resume");
  const t = await clock(p).textContent();
  await p.waitForTimeout(650);
  await expect(clock(p)).toHaveText(t);
});
test("failed write preserves the previous save and offers export", async ({
  page: p,
}) => {
  await expect.poll(async () => !!(await state(p))).toBe(true);
  await p.evaluate(() => {
    IDBObjectStore.prototype.put = function () {
      throw new DOMException("quota", "QuotaExceededError");
    };
  });
  await tap(p, "Pitch");
  await expect(p.locator(".failure")).toBeVisible();
  await expect.poll(async () => (await state(p)).ui.view).toBe("Overview");
});
test("dismissal and replay are read-only until shape is acknowledged", async ({
  page: p,
}) => {
  await expect.poll(async () => !!(await state(p))).toBe(true);
  await p.evaluate(async () => {
    await new Promise((resolve) => {
      const r = indexedDB.open("o11-hold-the-line");
      r.onsuccess = () => {
        const db = r.result,
          t = db.transaction("slots", "readwrite"),
          s = t.objectStore("slots"),
          q = s.get(0);
        q.onsuccess = () => {
          const data = q.result,
            m = data.m,
            price = m.players.find((p) => p.id === 10);
          m.tick = 4 * 82 * 60;
          m.needsReview = true;
          price.status = "red";
          price.booked = true;
          const e = {
            id: 8,
            at: m.tick,
            kind: "red",
            side: 0,
            title: price.name,
            actor: 10,
            detail: "Second yellow • Late challenge on Dunn",
          };
          m.events.push(e);
          s.put(data, 0);
        };
        t.oncomplete = () => {
          db.close();
          resolve();
        };
      };
    });
  });
  await p.reload();
  await tap(p, "Review shape");
  await expect(p.locator("dialog")).toContainText("10 men");
  await tap(p, "Apply changes");
  await expect.poll(async () => (await state(p)).m.needsReview).toBe(false);
  await tap(p, "Match Centre");
  await tap(p, "Teams");
  await expect(p.locator(".teamlist")).toContainText("red");
});
test("play the closing stages, use a replay and reach full time", async ({
  page: p,
}) => {
  test.setTimeout(105000);
  await tap(p, "Subs");
  await tap(p, "Queue change");
  await tap(p, "Match speed");
  await tap(p, "32×");
  await tap(p, "Play");
  let replayed = false;
  for (let i = 0; i < 240; i++) {
    await p.waitForTimeout(325);
    if (
      (await p
        .locator("dialog[open] h2")
        .first()
        .textContent({ timeout: 50 })
        .catch(() => null)) === "Full time"
    )
      break;
    if (
      await p.getByRole("button", { name: "Review shape", exact: true }).count()
    ) {
      await tap(p, "Review shape");
      await tap(p, "Apply changes");
      await tap(p, "Resume");
    } else if (!replayed && (await state(p))?.clips.length) {
      await tap(p, "Replays");
      const b = p.locator("dialog .timeline button:enabled").first();
      if (await b.count()) {
        await b.click();
        const t = (await state(p)).m.tick;
        await p.waitForTimeout(540);
        expect((await state(p)).m.tick).toBe(t);
        await tap(p, "Back to match");
        replayed = true;
      } else await tap(p, "Close");
    }
  }
  await expect(p.locator(".result")).toBeVisible();
  const s = await state(p);
  expect(s.m.subs).toBe(2);
  expect(s.m.players.find((a) => a.id === 16).status).not.toBe("bench");
  expect(replayed).toBeTruthy();
  await tap(p.locator("dialog"), "Events");
  await p.locator("dialog .timeline button:enabled").first().click();
  await tap(p, "Pause");
  await tap(p, "Play");
  await expect(p.getByRole("button", { name: "Back to match" })).toBeVisible();
  await tap(p, "Back to match");
  await tap(p, "Report");
  await tap(p, "Play again");
  await tap(p, "New match");
  await expect(clock(p)).toHaveText("67:24");
});
test("backgrounding pauses the simulation and preserves a manual pause", async ({
  page: p,
}) => {
  await tap(p, "Play");
  await expect(clock(p)).not.toHaveText("67:24");
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(p.locator(".playrow button").first()).toHaveText("Resume");
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await tap(p, "Subs");
  await tap(p, "Cancel");
  await expect(p.locator(".playrow button").first()).toHaveText("Resume");
});
