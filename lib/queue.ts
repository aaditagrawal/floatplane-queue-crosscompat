export interface Video {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  duration: string;
  subchannel?: string;
}

export interface QueueState {
  queue: Video[];
  currentIndex: number;
}

export const postId = (url: string) => url.split("/post/")[1] ?? "";

export const restoreQueue = (queue: Video[], currentIndex: number): QueueState => ({
  queue,
  currentIndex,
});

export const addVideo = (state: QueueState, video: Video, setAsCurrent: boolean) => {
  const index = state.queue.findIndex((v) => v.id === video.id);
  if (index === -1) state.queue.push(video);
  if (setAsCurrent) state.currentIndex = index === -1 ? state.queue.length - 1 : index;
  return index === -1;
};

export const removeVideo = (state: QueueState, index: number) => {
  state.queue.splice(index, 1);
  if (state.currentIndex >= index && state.currentIndex > 0) state.currentIndex--;
  if (state.currentIndex >= state.queue.length) state.currentIndex = state.queue.length - 1;
};

export const moveVideo = (state: QueueState, from: number, to: number) => {
  if (from === to) return false;
  const movedItem = state.queue.splice(from, 1)[0];
  if (!movedItem) return false;
  state.queue.splice(to, 0, movedItem);
  if (state.currentIndex === from) {
    state.currentIndex = to;
  } else if (from < state.currentIndex && to >= state.currentIndex) {
    state.currentIndex--;
  } else if (from > state.currentIndex && to <= state.currentIndex) {
    state.currentIndex++;
  }
  return true;
};
