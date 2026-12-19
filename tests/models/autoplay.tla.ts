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

export const removeCurrent = () => {
  if (phase !== "playing" || queue[0] !== "a") return;
  queue.shift();
  currentIndex = 0;
};

export const finishVideo = () => {
  if (phase !== "playing") return;
  ended = true;
  snapshot = queue.slice();
  phase = "reading";
};

export const edit = (action: "clear" | "removeNext" | "swapNext" | "replay" | "leave") => {
  if ((phase !== "reading" && phase !== "waiting") || editName || snapshot[0] !== "a") return;
  editName = action;
  if (action === "replay") ended = false;
  if (action === "leave") path = "/";
  if (action === "clear") {
    queue = [];
    currentIndex = -1;
  }
  if (action === "removeNext") queue.splice(1, 1);
  if (action === "swapNext" && queue.length === 3) queue = ["a", "c", "b"];
};

export const resolveRead = (success: boolean) => {
  if (phase !== "reading") return;
  if (success) {
    queue = snapshot.slice();
    currentIndex = 0;
    // loadQueue(false) also runs checkAutoAdd with a ready title.
    if (path === "/post/a" && !queue.includes("a")) {
      queue.push("a");
      currentIndex = queue.length - 1;
    }
  } else {
    contextValid = false;
  }
  target = queue[currentIndex + 1] ?? "";
  phase = target ? "waiting" : "done";
};

export const fireTimer = () => {
  if (phase !== "waiting") return;
  currentIndex = 1;
  navigation = target;
  phase = "done";
};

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
