import { describe, expect, it } from "vitest";
import {
  generateInviteToken,
  normalizeInviteToken,
  normalizePhoneNumber,
} from "@/lib/normalize";
import { computeScaledDimensions } from "@/lib/webp-compress";
import {
  dispocamCommitSchema,
  guestImportRowSchema,
  wishSubmitSchema,
} from "@/lib/validators";

describe("normalizePhoneNumber", () => {
  it("normalizes Indonesian local and international numbers to 628...", () => {
    expect(normalizePhoneNumber("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhoneNumber("+62 813 9876 5432")).toBe("6281398765432");
    expect(normalizePhoneNumber("6285711223344")).toBe("6285711223344");
    expect(normalizePhoneNumber("8123456789")).toBe("628123456789");
  });

  it("rejects invalid phone numbers", () => {
    expect(normalizePhoneNumber("12345")).toBeNull();
    expect(normalizePhoneNumber("")).toBeNull();
  });
});

describe("inviteToken helpers", () => {
  it("normalizes whitespace and case", () => {
    expect(normalizeInviteToken("  AbC123XyZ9  ")).toBe("abc123xyz9");
  });

  it("generates lowercase url-safe tokens of expected length", () => {
    const token = generateInviteToken(10);
    expect(token).toMatch(/^[a-z0-9]{10}$/);
  });
});

describe("computeScaledDimensions", () => {
  it("scales landscape and portrait dimensions within max 2400px", () => {
    expect(computeScaledDimensions(4000, 3000)).toEqual({
      width: 2400,
      height: 1800,
    });
    expect(computeScaledDimensions(2160, 3840)).toEqual({
      width: 1350,
      height: 2400,
    });
    expect(computeScaledDimensions(1080, 1920)).toEqual({
      width: 1080,
      height: 1920,
    });
  });
});

describe("validators", () => {
  it("requires attendingCount >= 1 when rsvpStatus is hadir", () => {
    const bad = wishSubmitSchema.safeParse({
      token: "abc1234567",
      message: "Selamat menempuh hidup baru",
      rsvpStatus: "hadir",
      attendingCount: 0,
    });
    expect(bad.success).toBe(false);

    const good = wishSubmitSchema.safeParse({
      token: "abc1234567",
      message: "Selamat menempuh hidup baru",
      rsvpStatus: "hadir",
      attendingCount: 2,
    });
    expect(good.success).toBe(true);
  });

  it("enforces dispocam commit byte limit <= 1MB", () => {
    const tooLarge = dispocamCommitSchema.safeParse({
      token: "abc1234567",
      cloudinaryPublicId: "wealmosthere/dispocam/1",
      secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/test.webp",
      bytes: 2_000_000,
    });
    expect(tooLarge.success).toBe(false);
  });

  it("validates guest import rows", () => {
    const valid = guestImportRowSchema.safeParse({
      name: "Budi Santoso",
      phone: "081234567890",
      quota_limit: "7",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.quota_limit).toBe(7);
    }
  });
});
