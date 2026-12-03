import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockDeleteCloudinary = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseConfigured: () => true,
  getSupabaseServerClient: () => ({
    from: mockFrom,
    rpc: mockRpc,
    channel: () => ({ send: vi.fn() }),
    removeChannel: vi.fn(),
  }),
}));

vi.mock("@/lib/cloudinary", async () => {
  const actual = await vi.importActual<typeof import("@/lib/cloudinary")>(
    "@/lib/cloudinary"
  );
  return {
    ...actual,
    deleteCloudinaryAsset: mockDeleteCloudinary,
  };
});

describe("API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CLOUDINARY_CLOUD_NAME = "demo";
    process.env.CLOUDINARY_API_KEY = "key";
    process.env.CLOUDINARY_API_SECRET = "secret";
    process.env.ADMIN_PIN = "170127";
    process.env.ADMIN_SESSION_SECRET = "super-secret-for-tests";
  });

  it("POST /api/dispocam/sign rejects exhausted guest quota with 409", async () => {
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: "g1", quota_limit: 5, quota_used: 5 },
            error: null,
          }),
        }),
      }),
    });

    const { POST } = await import("@/app/api/dispocam/sign/route");
    const res = await POST(
      new Request("http://localhost/api/dispocam/sign", {
        method: "POST",
        body: JSON.stringify({ token: "abc1234567" }),
      })
    );

    expect(res.status).toBe(409);
    const json = await res.json();
    expect(json.error.code).toBe("QUOTA_EXHAUSTED");
  });

  it("POST /api/dispocam/commit cleans up Cloudinary orphan when RPC throws QUOTA_EXHAUSTED", async () => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "QUOTA_EXHAUSTED" },
    });

    const { POST } = await import("@/app/api/dispocam/commit/route");
    const res = await POST(
      new Request("http://localhost/api/dispocam/commit", {
        method: "POST",
        body: JSON.stringify({
          token: "abc1234567",
          cloudinaryPublicId: "wealmosthere/dispocam/orphan",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/orphan.webp",
          bytes: 120000,
        }),
      })
    );

    expect(res.status).toBe(409);
    expect(mockDeleteCloudinary).toHaveBeenCalledWith("wealmosthere/dispocam/orphan");
  });

  it("POST /api/wishes persists wish and returns 201", async () => {
    mockRpc.mockResolvedValue({
      data: {
        id: "w1",
        authorName: "Budi Santoso",
        message: "Selamat menempuh hidup baru!",
        rsvpStatus: "hadir",
        attendingCount: 2,
        createdAt: "2026-12-01T00:00:00Z",
      },
      error: null,
    });

    const { POST } = await import("@/app/api/wishes/route");
    const res = await POST(
      new Request("http://localhost/api/wishes", {
        method: "POST",
        body: JSON.stringify({
          token: "abc1234567",
          message: "Selamat menempuh hidup baru!",
          rsvpStatus: "hadir",
          attendingCount: 2,
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.wish.authorName).toBe("Budi Santoso");
  });

  it("GET /api/admin/overview blocks unauthenticated callers with 401", async () => {
    vi.doMock("next/headers", () => ({
      cookies: async () => ({
        get: () => undefined,
      }),
    }));

    const { GET } = await import("@/app/api/admin/overview/route");
    const res = await GET();
    expect(res.status).toBe(401);
  });
});
