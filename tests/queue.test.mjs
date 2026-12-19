import { expect, test } from "bun:test";
import { addVideo, moveVideo, postId, removeVideo, restoreQueue } from "../lib/queue.ts";

const post = (id) => ({ id, url: `/post/${id}`, title: id, thumbnail: "", duration: "" });

test("invalid stored positions mean no selection, never a phantom row", () => {
  for (const index of [-3, -1, 0, 1, 2, 50]) {
    expect(restoreQueue([], index).currentIndex).toBe(-1);
    expect(restoreQueue([post("a"), post("b")], index).currentIndex).toBe(
      index === 0 || index === 1 ? index : -1,
    );
  }
});

test("a thumbnail and its post share one slot, retaining the original link", () => {
  const state = restoreQueue([], -1);
  const url = "https://www.floatplane.com/post/a?time=1#chapter";
  addVideo(state, { ...post(postId(url)), url }, false);
  addVideo(state, post("a"), true);
  expect(state.queue.map((v) => v.url)).toEqual([url]);
  expect(state.currentIndex).toBe(0);
});

test("legacy duplicate links collapse without shifting the selected post", () => {
  const items = [post("a?time=1"), post("a"), post("b")];
  const restored = restoreQueue(items, 2);
  expect(restored.queue.map((v) => v.id)).toEqual(["a", "b"]);
  expect(restored.currentIndex).toBe(1);
  expect(restoreQueue(items, 1).currentIndex).toBe(0);
});

test("moving or removing other posts tracks the selected ID; removing it unselects", () => {
  const state = restoreQueue(["a", "b", "c"].map(post), 1);
  moveVideo(state, 0, 2);
  expect(state.queue.map((v) => v.id)).toEqual(["b", "c", "a"]);
  expect(state.currentIndex).toBe(0);
  moveVideo(state, 0, 2);
  removeVideo(state, 0);
  expect(state.currentIndex).toBe(1);
  removeVideo(state, 1);
  expect(state.currentIndex).toBe(-1);
});

test("invalid drop positions do not splice a video or move the cursor", () => {
  for (const index of [-1, 2, NaN, 0.5]) {
    const state = restoreQueue([post("a"), post("b")], 0);
    expect(moveVideo(state, index, 0)).toBe(false);
    expect(moveVideo(state, 0, index)).toBe(false);
    expect(state).toEqual({ queue: [post("a"), post("b")], currentIndex: 0 });
  }
});
