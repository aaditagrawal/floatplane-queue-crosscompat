import { moveVideo } from "../../lib/queue.ts";

let state = {
  queue: [
    { id: "a", url: "/post/a", title: "A", thumbnail: "", duration: "" },
    { id: "b", url: "/post/b", title: "B", thumbnail: "", duration: "" },
  ],
  currentIndex: 0,
};

export const invalidDrop = (from: -1 | 2, to: 0 | 1) => {
  moveVideo(state, from, to);
};

export const ignoresInvalidDrag = () =>
  state.queue[0]?.id === "a" && state.queue[1]?.id === "b" && state.currentIndex === 0;
