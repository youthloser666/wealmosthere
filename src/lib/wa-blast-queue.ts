import type { AdminGuest } from "@/lib/supabase/types";

export interface WaBlastQueueState {
  queueIds: string[];
  sentIds: string[];
  skippedIds: string[];
}

export interface WaBlastQueueProgress {
  currentGuestId: string | null;
  sentCount: number;
  skippedCount: number;
  remainingCount: number;
  totalInSession: number;
  currentIndex: number;
  isComplete: boolean;
}

export function createWaBlastQueue(
  guests: readonly Pick<AdminGuest, "id" | "waStatus">[]
): WaBlastQueueState {
  const queueIds = guests
    .filter((guest) => guest.waStatus !== "sent")
    .map((guest) => guest.id);

  return {
    queueIds,
    sentIds: [],
    skippedIds: [],
  };
}

export function advanceAfterSend(
  state: WaBlastQueueState,
  guestId: string
): WaBlastQueueState {
  const nextQueue = state.queueIds.filter((id) => id !== guestId);
  const nextSent = state.sentIds.includes(guestId)
    ? state.sentIds
    : [...state.sentIds, guestId];

  return {
    queueIds: nextQueue,
    sentIds: nextSent,
    skippedIds: state.skippedIds.filter((id) => id !== guestId),
  };
}

export function advanceAfterSkip(
  state: WaBlastQueueState,
  guestId: string
): WaBlastQueueState {
  const nextQueue = state.queueIds.filter((id) => id !== guestId);
  const nextSkipped = state.skippedIds.includes(guestId)
    ? state.skippedIds
    : [...state.skippedIds, guestId];

  return {
    queueIds: nextQueue,
    sentIds: state.sentIds,
    skippedIds: nextSkipped,
  };
}

export function undoLastSent(state: WaBlastQueueState): {
  nextState: WaBlastQueueState;
  undoneGuestId: string | null;
} {
  if (state.sentIds.length === 0) {
    return { nextState: state, undoneGuestId: null };
  }

  const undoneGuestId = state.sentIds[state.sentIds.length - 1];
  const nextSent = state.sentIds.slice(0, -1);
  const nextQueue = [
    undoneGuestId,
    ...state.queueIds.filter((id) => id !== undoneGuestId),
  ];

  return {
    nextState: {
      queueIds: nextQueue,
      sentIds: nextSent,
      skippedIds: state.skippedIds.filter((id) => id !== undoneGuestId),
    },
    undoneGuestId,
  };
}

export function getQueueProgress(state: WaBlastQueueState): WaBlastQueueProgress {
  const sentCount = state.sentIds.length;
  const skippedCount = state.skippedIds.length;
  const remainingCount = state.queueIds.length;
  const totalInSession = sentCount + skippedCount + remainingCount;
  const isComplete = remainingCount === 0;
  const currentIndex = isComplete
    ? totalInSession
    : sentCount + skippedCount + 1;

  return {
    currentGuestId: state.queueIds[0] ?? null,
    sentCount,
    skippedCount,
    remainingCount,
    totalInSession,
    currentIndex,
    isComplete,
  };
}
