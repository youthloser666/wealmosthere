import { describe, expect, it } from "vitest";
import {
  advanceAfterSend,
  advanceAfterSkip,
  createWaBlastQueue,
  getQueueProgress,
  undoLastSent,
} from "@/lib/wa-blast-queue";
import {
  buildWhatsAppInvitationText,
  buildWhatsAppTargetUrl,
} from "@/lib/whatsapp-share";

describe("whatsapp target URL builders", () => {
  it("builds desktop whatsapp:// and single-tab web.whatsapp.com URLs with identical message text", () => {
    const expectedText = buildWhatsAppInvitationText(
      "Aldo",
      "http://wealmosthere.site/i/abc12345"
    );
    expect(expectedText).toContain("https://wealmosthere.site/i/abc12345");

    const desktopUrl = buildWhatsAppTargetUrl(
      "6289619188950",
      "Aldo",
      "http://wealmosthere.site/i/abc12345",
      "desktop"
    );
    expect(desktopUrl).toBe(
      `whatsapp://send?phone=6289619188950&text=${encodeURIComponent(expectedText)}`
    );

    const webUrl = buildWhatsAppTargetUrl(
      "6289619188950",
      "Aldo",
      "http://wealmosthere.site/i/abc12345",
      "web"
    );
    expect(webUrl).toBe(
      `https://web.whatsapp.com/send?phone=6289619188950&text=${encodeURIComponent(expectedText)}`
    );
  });
});

describe("wa blast queue state machine", () => {
  it("queues only unsent (pending and failed) guests in order", () => {
    const state = createWaBlastQueue([
      { id: "g1", waStatus: "sent" },
      { id: "g2", waStatus: "pending" },
      { id: "g3", waStatus: "failed" },
      { id: "g4", waStatus: "sent" },
    ]);

    expect(state).toEqual({
      queueIds: ["g2", "g3"],
      sentIds: [],
      skippedIds: [],
    });
    expect(getQueueProgress(state)).toEqual({
      currentGuestId: "g2",
      sentCount: 0,
      skippedCount: 0,
      remainingCount: 2,
      totalInSession: 2,
      currentIndex: 1,
      isComplete: false,
    });
  });

  it("advances cleanly on send/skip, prevents duplicates, and undoes LIFO to front", () => {
    let state = createWaBlastQueue([
      { id: "g1", waStatus: "pending" },
      { id: "g2", waStatus: "pending" },
      { id: "g3", waStatus: "pending" },
    ]);

    state = advanceAfterSend(state, "g1");
    state = advanceAfterSend(state, "g1"); // duplicate guard
    expect(state).toEqual({
      queueIds: ["g2", "g3"],
      sentIds: ["g1"],
      skippedIds: [],
    });

    state = advanceAfterSkip(state, "g2");
    expect(getQueueProgress(state)).toEqual({
      currentGuestId: "g3",
      sentCount: 1,
      skippedCount: 1,
      remainingCount: 1,
      totalInSession: 3,
      currentIndex: 3,
      isComplete: false,
    });

    state = advanceAfterSend(state, "g3");
    expect(getQueueProgress(state).isComplete).toBe(true);

    const undone = undoLastSent(state);
    expect(undone.undoneGuestId).toBe("g3");
    expect(undone.nextState).toEqual({
      queueIds: ["g3"],
      sentIds: ["g1"],
      skippedIds: ["g2"],
    });

    const undone2 = undoLastSent(undone.nextState);
    expect(undone2.undoneGuestId).toBe("g1");
    expect(undone2.nextState.queueIds).toEqual(["g1", "g3"]);

    const emptyUndo = undoLastSent(undone2.nextState);
    expect(emptyUndo.undoneGuestId).toBeNull();
    expect(emptyUndo.nextState).toBe(undone2.nextState);
  });
});
