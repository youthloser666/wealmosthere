import { describe, expect, it } from "vitest";
import {
  buildInvitationTitle,
  INVITATION_BASE_TITLE,
  INVITATION_META_DESCRIPTION,
} from "@/lib/invitation-metadata";

describe("invitation metadata formatting", () => {
  it("uses 'We Almost There 🩷 🎀' as the default title", () => {
    expect(INVITATION_BASE_TITLE).toBe("We Almost There 🩷 🎀");
    expect(buildInvitationTitle(null)).toBe("We Almost There 🩷 🎀");
    expect(buildInvitationTitle("   ")).toBe("We Almost There 🩷 🎀");
  });

  it("formats personalized titles directly with the guest name and removes legacy prefixes", () => {
    const title = buildInvitationTitle("David & Monic");
    expect(title).toBe("We Almost There 🩷 🎀 — David & Monic");
    expect(title).not.toContain("Khusus untuk");
    expect(title).not.toContain("Undangan Pernikahan Nisa & Reyfaldi");
  });

  it("limits meta description strictly to schedule, date, and venue", () => {
    expect(INVITATION_META_DESCRIPTION).toBe(
      "Minggu, 17 Januari 2027 • 08.00 WIB • Joglo Nokerto, Magelang"
    );
  });
});
