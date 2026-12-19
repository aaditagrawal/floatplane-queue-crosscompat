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

export const postId = (url: string) => url.match(/\/post\/([^/?#]+)/)?.[1] ?? "";

export const restoreQueue = (stored: Video[], storedIndex: number): QueueState => {
  const queue: Video[] = [];
  const slots = new Map<string, number>();
  let currentIndex = -1;
  // Older queues used the entire link suffix as ID. Keep the first URL,
  // but map a selection on any duplicate to that same row.
  for (let i = 0; i < stored.length; i++) {
    const video = stored[i];
    if (!video?.url) continue;
    const id = postId(String(video.url));
    if (!id) continue;
    let slot = slots.get(id);
    if (slot === undefined) {
      slot = queue.length;
      slots.set(id, slot);
      queue.push({ ...video, id });
    }
    if (i === storedIndex) currentIndex = slot;
  }
  return { queue, currentIndex };
};

export const addVideo = (state: QueueState, video: Video, setAsCurrent: boolean) => {
  const index = state.queue.findIndex((v) => v.id === video.id);
  if (index === -1) state.queue.push(video);
  if (setAsCurrent) state.currentIndex = index === -1 ? state.queue.length - 1 : index;
  return index === -1;
};

export const removeVideo = (state: QueueState, index: number) => {
  state.queue.splice(index, 1);
  if (state.currentIndex === index) state.currentIndex = -1;
  else if (state.currentIndex > index) state.currentIndex--;
};

export const moveVideo = (state: QueueState, from: number, to: number) => {
  const movedItem = state.queue[from];
  if (!movedItem || !state.queue[to] || from === to) return false;
  const current = state.queue[state.currentIndex];
  state.queue.splice(from, 1);
  state.queue.splice(to, 0, movedItem);
  if (current) state.currentIndex = state.queue.indexOf(current);
  return true;
};
