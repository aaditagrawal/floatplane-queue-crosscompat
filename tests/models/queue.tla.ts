import { addVideo, moveVideo, removeVideo, restoreQueue } from "../../lib/queue.ts";

type Slot = 0 | 1 | 2;
let state = restoreQueue([], -1);
// Independent oracle: editing the queue cannot start a different video.
let playing = "";

export const add = (id: "a" | "b" | "c", current: boolean) => {
  addVideo(state, { id, url: "/post/" + id, title: id, thumbnail: "", duration: "" }, current);
  if (current) playing = id;
};

export const remove = (slot: Slot) => {
  const item = state.queue[slot];
  if (!item) return;
  if (item.id === playing) playing = "";
  removeVideo(state, slot);
};

export const drop = (from: Slot, to: Slot) => {
  if (from >= state.queue.length || to >= state.queue.length) return;
  moveVideo(state, from, to);
};

export const navigate = (direction: -1 | 1) => {
  const next = state.currentIndex + direction;
  const item = state.queue[next];
  if (!item) return;
  state.currentIndex = next;
  playing = item.id;
};

export const clear = () => {
  state = restoreQueue([], -1);
  playing = "";
};

export const validCursor = () =>
  state.currentIndex >= -1 && state.currentIndex < state.queue.length;
export const tracksPlayingVideo = () => (state.queue[state.currentIndex]?.id ?? "") === playing;
export const unique = () =>
  state.queue.every((item, i) => state.queue.findIndex((v) => v.id === item.id) === i);
