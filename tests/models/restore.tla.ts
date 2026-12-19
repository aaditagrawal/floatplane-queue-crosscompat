import { restoreQueue } from "../../lib/queue.ts";

const a = { id: "a", url: "/post/a", title: "A", thumbnail: "", duration: "" };
const b = { id: "b", url: "/post/b", title: "B", thumbnail: "", duration: "" };
let state = restoreQueue([], -1);

export const load = (length: 0 | 1 | 2, index: number) => {
  state = restoreQueue([a, b].slice(0, length), index);
};

export const restoredCursorInRange = () =>
  state.currentIndex >= -1 && state.currentIndex < state.queue.length;
