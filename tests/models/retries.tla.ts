// Initial load on /post/a with [b] and no title yet. Both callbacks
// are outstanding. Missing title/video retries stutter until ready.
let queue = ["b"];
let path = "/post/a";
let cleared = false;
let addedOn = "";
let playedOn = "";
let playedAfterClear = false;

export const clear = () => {
  cleared = true;
  queue = [];
};

export const leave = () => {
  path = "/post/b";
};

// isActivePage: Clear replaces the queue and the new queue is empty.
const active = () => path === "/post/a" && queue.length > 0;

export const titleReady = () => {
  if (addedOn || !active()) return;
  addedOn = path;
  queue.push("a");
};

export const videoReady = () => {
  if (playedOn || !active()) return;
  playedOn = path;
  playedAfterClear = cleared;
};

export const retryDoesNotUndoClear = () => !cleared || queue.length === 0;
export const retryDoesNotPlayAfterClear = () => !playedAfterClear;
export const titleBelongsToPost = () => !addedOn || addedOn === "/post/a";
export const playBelongsToPost = () => !playedOn || playedOn === "/post/a";
