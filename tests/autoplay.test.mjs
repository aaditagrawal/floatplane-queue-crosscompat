import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { setImmediate } from "node:timers/promises";
import { runInNewContext } from "node:vm";
import * as queue from "../lib/queue.ts";

const source = readFileSync(new URL("../entrypoints/content.ts", import.meta.url), "utf8")
  .replace('import "../assets/content-styles.css";', "")
  .replace(/import \{[^}]+\} from "..\/lib\/queue";/, "")
  .replace("export default", "globalThis.content =")
  .replace(
    "    // Initialize",
    "    globalThis.api = { STATE, loadQueue, clearQueue, removeFromQueue, setupAutoplay };\n    // Initialize",
  );
const javascript = new Bun.Transpiler({ loader: "ts" }).transformSync(source);

const post = (id) => ({ id, title: id, url: `/post/${id}`, thumbnail: "", duration: "" });

async function page(ids = ["a", "b", "c"]) {
  let saved = { fp_queue: ids.map(post), fp_queue_index: 0 };
  const storage = {
    get: async () => structuredClone(saved),
    set: async (data) => {
      saved = structuredClone(data);
    },
  };
  const timers = [];
  const location = { pathname: "/post/a", href: "/post/a" };
  const video = {
    dataset: {},
    ended: false,
    plays: 0,
    async play() {
      this.plays++;
    },
    addEventListener(name, fn) {
      this[name + "Handler"] = fn;
    },
  };
  const document = {
    readyState: "loading",
    title: "",
    addEventListener() {},
    getElementById: () => null,
    querySelector: (selector) => (selector === "video" ? video : null),
    body: { appendChild() {} },
    createElement: () => ({ classList: { add() {}, remove() {} } }),
  };
  const context = {
    ...queue,
    defineContentScript: (options) => options,
    document,
    browser: { storage: { local: storage } },
    window: { location },
    setTimeout: (callback, ms) => timers.push({ callback, ms }),
  };
  runInNewContext(javascript, context);
  await context.content.main();
  const api = context.api;
  api.setupAutoplay();
  const finish = () => {
    video.ended = true;
    video.endedHandler();
  };
  const fire = async (ms) => {
    for (const timer of timers.splice(0)) {
      if (timer.ms === ms) timer.callback();
      else timers.push(timer);
    }
    await setImmediate();
  };
  return { api, timers, storage, saved: () => saved, location, document, video, finish, fire };
}

test("refreshing an ended video never schedules initial-page autoplay", async () => {
  const { api, timers } = await page();
  await api.loadQueue(false);
  expect(timers).toHaveLength(0);
  await api.loadQueue();
  expect(timers).toHaveLength(1);
});

test("an unchanged queue advances exactly one slot after the delay", async () => {
  const p = await page();
  await p.api.loadQueue(false);
  p.finish();
  await setImmediate();
  expect(p.location.href).toBe("/post/a");
  await p.fire(1500);
  expect(p.location.href).toBe("/post/b");
  expect(p.saved().fp_queue_index).toBe(1);
});

for (const action of ["clear", "replay"]) {
  test(`a pending refresh respects ${action} during the storage read`, async () => {
    const p = await page();
    await p.api.loadQueue(false);
    const read = Promise.withResolvers();
    p.storage.get = () => read.promise;
    const snapshot = p.saved();
    p.finish();
    if (action === "clear") p.api.clearQueue();
    else p.video.ended = false;
    read.resolve(snapshot);
    await setImmediate();
    expect(p.api.STATE.queue).toEqual(p.saved().fp_queue);
    await p.fire(1500);
    expect(p.saved().fp_queue_index).toBe(action === "clear" ? -1 : 0);
    expect(p.location.href).toBe("/post/a");
  });
}

test("a failed refresh cannot schedule the old successor", async () => {
  const p = await page();
  await p.api.loadQueue(false);
  p.storage.get = async () => {
    throw new Error("context lost");
  };
  p.finish();
  await setImmediate();
  expect(p.timers.some((t) => t.ms === 1500)).toBe(false);
  expect(p.api.STATE.contextValid).toBe(false);
});

for (const action of ["read failure", "clear", "changed successor"]) {
  test(`the final storage check stops on ${action}`, async () => {
    const p = await page();
    await p.api.loadQueue(false);
    p.finish();
    await setImmediate();
    const read = Promise.withResolvers();
    p.storage.get = () => read.promise;
    const snapshot = p.saved();
    await p.fire(1500);
    if (action === "read failure") read.reject(new Error("context lost"));
    if (action === "clear") {
      p.api.clearQueue();
      read.resolve(snapshot);
    }
    if (action === "changed successor") {
      read.resolve({ fp_queue: ["a", "c", "b"].map(post), fp_queue_index: 0 });
    }
    await setImmediate();
    expect(p.location.href).toBe("/post/a");
    expect(p.api.STATE.contextValid).toBe(action !== "read failure");
    expect(p.api.STATE.queue.map((v) => v.id)).toEqual(
      action === "clear" ? [] : action === "changed successor" ? ["a", "c", "b"] : ["a", "b", "c"],
    );
  });
}

test("ending a removed post does not append it again", async () => {
  const p = await page();
  p.document.title = "Title A";
  await p.api.loadQueue(false);
  p.api.removeFromQueue(0);
  p.finish();
  await setImmediate();
  await p.fire(1500);
  expect(p.saved().fp_queue.map((v) => v.id)).toEqual(["b", "c"]);
  expect(p.location.href).toBe("/post/a");
});

for (const action of ["clear", "remove next", "replay", "leave", "another tab clears"]) {
  test(`pending advance stops on ${action}`, async () => {
    const p = await page();
    await p.api.loadQueue(false);
    p.finish();
    await setImmediate();
    expect(p.timers.filter((t) => t.ms === 1500)).toHaveLength(1);
    if (action === "clear") p.api.clearQueue();
    if (action === "remove next") p.api.removeFromQueue(1);
    if (action === "replay") p.video.ended = false;
    if (action === "leave") p.location.pathname = p.location.href = "/";
    if (action === "another tab clears") await p.storage.set({ fp_queue: [], fp_queue_index: -1 });
    const before = p.saved();
    await p.fire(1500);
    expect(p.location.href).toBe(action === "leave" ? "/" : "/post/a");
    expect(p.saved()).toEqual(before);
  });
}

for (const action of ["clear", "leave", "stay"]) {
  test(`late title and play callbacks after ${action}`, async () => {
    const p = await page(["b"]);
    await p.api.loadQueue();
    expect(p.timers.filter((t) => t.ms === 1000)).toHaveLength(2);
    if (action === "clear") p.api.clearQueue();
    if (action === "leave") p.location.pathname = p.location.href = "/post/b";
    p.document.title = "Now ready";
    await p.fire(1000);
    const expected = action === "clear" ? [] : action === "leave" ? ["b"] : ["b", "a"];
    expect({ ids: p.saved().fp_queue.map((v) => v.id), plays: p.video.plays }).toEqual({
      ids: expected,
      plays: action === "stay" ? 1 : 0,
    });
  });
}

test("a rejected play promise cannot click a fallback after Clear", async () => {
  const p = await page();
  const play = Promise.withResolvers();
  p.video.play = () => play.promise;
  let clicked = false;
  p.document.querySelector = (selector) =>
    selector === "video"
      ? p.video
      : {
          click() {
            clicked = true;
          },
        };
  await p.api.loadQueue();
  await p.fire(1000);
  p.api.clearQueue();
  play.reject(new Error("autoplay blocked"));
  await setImmediate();
  expect(clicked).toBe(false);
});
