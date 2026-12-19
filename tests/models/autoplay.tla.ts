// The ended listener on /post/a. Split the storage read and the 1.5 s timer
// so a user action can run on either side of the promise resolution.
let phase = "playing";
let queue = ["a", "b", "c"];
let currentIndex = 0;
let snapshot: string[] = [];
let contextValid = true;
let ended = false;
let path = "/post/a";
let target = "";
let navigation = "";
let editName = "";
let revision = 0;
let start = 0;

export const removeCurrent = () => {
  if (phase !== "playing" || queue[0] !== "a") return;
  queue.shift();
  currentIndex = -1;
  revision++;
};

export const finishVideo = () => {
  if (phase !== "playing") return;
  ended = true;
  start = ++revision;
  snapshot = queue.slice();
  phase = "reading";
};

export const edit = (action: "clear" | "removeNext" | "swapNext" | "replay" | "leave") => {
  if (phase === "playing" || phase === "done" || editName || snapshot[0] !== "a") return;
  editName = action;
  if (action === "replay") ended = false;
  else if (action === "leave") path = "/";
  else revision++;
  if (action === "clear") {
    queue = [];
    currentIndex = -1;
  }
  if (action === "removeNext") queue.splice(1, 1);
  if (action === "swapNext" && queue.length === 3) queue = ["a", "c", "b"];
};

const stillEnded = () => contextValid && start === revision && ended && path === "/post/a";

export const resolveRead = (success: boolean) => {
  if (phase !== "reading" && phase !== "rechecking") return;
  if (!success) contextValid = false;
  if (contextValid && start === revision) {
    queue = snapshot.slice();
    currentIndex = path === "/post/a" ? queue.indexOf("a") : -1;
  }
  const next = currentIndex < 0 ? "" : (queue[currentIndex + 1] ?? "");
  if (phase === "reading" && stillEnded() && next) {
    target = next;
    phase = "waiting";
    return;
  }
  if (phase === "rechecking" && stillEnded() && next === target) {
    currentIndex++;
    navigation = next;
  }
  target = "";
  phase = "done";
};

export const clearInOtherTab = () => {
  if (phase !== "waiting" || editName) return;
  editName = "remoteClear";
};

export const fireTimer = () => {
  if (phase !== "waiting") return;
  if (!stillEnded()) {
    phase = "done";
    target = "";
    return;
  }
  snapshot = editName === "remoteClear" ? [] : queue.slice();
  phase = "rechecking";
};

export const failedRecheckStops = () => contextValid || !navigation;
export const keepsEdit = () => {
  if (editName === "clear") return queue.length === 0;
  if (editName === "removeNext") return !queue.includes("b");
  if (editName === "swapNext") return queue[1] === "c";
  return true;
};
export const noReinsertion = () =>
  !snapshot.length || snapshot.includes("a") || !queue.includes("a");
export const noAdvanceOnReadFailure = () => contextValid || !target;
export const stillNext = () =>
  !navigation || (currentIndex === 1 && queue[0] === "a" && queue[1] === navigation);
export const stillEndedHere = () => !navigation || (ended && path === "/post/a");
export const advancesWhenUnchanged = () =>
  phase !== "done" || !!editName || !contextValid || snapshot[0] !== "a" || navigation === "b";
