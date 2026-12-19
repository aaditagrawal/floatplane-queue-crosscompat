import { addVideo, postId, restoreQueue } from "../../lib/queue.ts";

let state = restoreQueue([], -1);

export const addLink = (url: "/post/a" | "/post/a?time=1" | "/post/a#comments") => {
  addVideo(state, { id: postId(url), url, title: "A", thumbnail: "", duration: "" }, false);
};

export const visitPost = () => {
  if (!state.queue.length) return;
  addVideo(state, { id: "a", url: "/post/a", title: "A", thumbnail: "", duration: "" }, true);
};

export const oneEntryPerPost = () => state.queue.length <= 1;
