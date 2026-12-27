import { beforeEach, describe, expect, it, vi } from "vitest";
import { signAdminSessionToken } from "@/lib/admin-auth";

const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockDeleteCloudinary = vi.fn();
let mockAdminCookie: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "wealmosthere_admin" && mockAdminCookie
        ? { name, value: mockAdminCookie }
        : undefined,
  }),
}));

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

const SAMPLE_UUID = "11111111-1111-4111-8111-111111111111";

describe("API routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CLOUDINARY_CLOUD_NAME = "demo";
    process.env.CLOUDINARY_API_KEY = "key";
    process.env.CLOUDINARY_API_SECRET = "secret";
    process.env.ADMIN_PIN = "170127";
    process.env.ADMIN_SESSION_SECRET = "super-secret-for-tests";
    process.env.PUBLIC_INVITE_BASE_URL = "https://wealmosthere.vercel.app";
    mockAdminCookie = undefined;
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

  it("POST /api/dispocam/sign allows webp/jpg/jpeg formats for Android and iPhone", async () => {
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: "g1", quota_limit: 5, quota_used: 1 },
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

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.allowedFormats).toBe("webp,jpg,jpeg");
    expect(json.format).toBeUndefined();
    expect(typeof json.signature).toBe("string");
    expect(json.signature.length).toBeGreaterThan(10);
  });

  it("POST /api/dispocam/commit accepts valid .jpg and .webp Cloudinary URLs and rejects .png", async () => {
    mockRpc.mockResolvedValue({
      data: {
        photo: { id: "p1" },
        quota: { used: 2, limit: 5 },
      },
      error: null,
    });

    const { POST } = await import("@/app/api/dispocam/commit/route");

    const jpgRes = await POST(
      new Request("http://localhost/api/dispocam/commit", {
        method: "POST",
        body: JSON.stringify({
          token: "abc1234567",
          cloudinaryPublicId: "wealmosthere/dispocam/iphone",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/iphone.jpg",
          bytes: 650000,
        }),
      })
    );
    expect(jpgRes.status).toBe(201);

    const webpRes = await POST(
      new Request("http://localhost/api/dispocam/commit", {
        method: "POST",
        body: JSON.stringify({
          token: "abc1234567",
          cloudinaryPublicId: "wealmosthere/dispocam/android",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/android.webp",
          bytes: 720000,
        }),
      })
    );
    expect(webpRes.status).toBe(201);

    const pngRes = await POST(
      new Request("http://localhost/api/dispocam/commit", {
        method: "POST",
        body: JSON.stringify({
          token: "abc1234567",
          cloudinaryPublicId: "wealmosthere/dispocam/raw",
          secureUrl: "https://res.cloudinary.com/demo/image/upload/v1/raw.png",
          bytes: 720000,
        }),
      })
    );
    expect(pngRes.status).toBe(400);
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

  it("blocks unauthenticated admin callers with 401 across endpoints", async () => {
    const overview = await import("@/app/api/admin/overview/route");
    expect(
      (await overview.GET(new Request("http://localhost/api/admin/overview")))
        .status
    ).toBe(401);

    const guestsRoute = await import("@/app/api/admin/guests/route");
    expect(
      (
        await guestsRoute.POST(
          new Request("http://localhost/api/admin/guests", {
            method: "POST",
            body: JSON.stringify({ displayName: "A", phone: "08123456789" }),
          })
        )
      ).status
    ).toBe(401);

    const exportRoute = await import("@/app/api/admin/guests/export/route");
    expect(
      (
        await exportRoute.GET(
          new Request("http://localhost/api/admin/guests/export")
        )
      ).status
    ).toBe(401);

    const wishRoute = await import("@/app/api/admin/wishes/[id]/route");
    expect(
      (
        await wishRoute.DELETE(
          new Request(`http://localhost/api/admin/wishes/${SAMPLE_UUID}`, {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: SAMPLE_UUID }) }
        )
      ).status
    ).toBe(401);
  });

  it("POST /api/admin/logout expires the admin cookie", async () => {
    const { POST } = await import("@/app/api/admin/logout/route");
    const res = await POST();
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("wealmosthere_admin=");
    expect(setCookie).toContain("Max-Age=0");
  });

  it("POST /api/admin/guests creates normalized guest (201) and rejects duplicate phone (409)", async () => {
    mockAdminCookie = signAdminSessionToken();

    // 1. Duplicate phone returns 409
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: "g-dup", display_name: "Budi Lama" },
            error: null,
          }),
        }),
      }),
    });

    const { POST } = await import("@/app/api/admin/guests/route");
    const dupRes = await POST(
      new Request("http://localhost/api/admin/guests", {
        method: "POST",
        body: JSON.stringify({ displayName: "Budi Baru", phone: "081234567890" }),
      })
    );
    expect(dupRes.status).toBe(409);
    expect((await dupRes.json()).error.code).toBe("DUPLICATE_PHONE");

    // 2. New phone creates guest with 201
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
      insert: () => ({
        select: () => ({
          single: async () => ({
            data: {
              id: SAMPLE_UUID,
              display_name: "Budi Baru",
              phone_normalized: "6281234567890",
              group_label: "Kampus",
              invite_token: "tok1234567",
              quota_limit: 5,
              quota_used: 0,
              rsvp_status: "pending",
              attending_count: 0,
              wa_status: "pending",
              wa_sent_at: null,
            },
            error: null,
          }),
        }),
      }),
    });

    const okRes = await POST(
      new Request("http://localhost/api/admin/guests", {
        method: "POST",
        body: JSON.stringify({
          displayName: "Budi Baru",
          phone: "0812-3456-7890",
          groupLabel: "Kampus",
          quotaLimit: 5,
        }),
      })
    );
    expect(okRes.status).toBe(201);
    const okJson = await okRes.json();
    expect(okJson.guest.phoneNormalized).toBe("6281234567890");
    expect(okJson.guest.inviteToken).toBe("tok1234567");
  });

  it("PATCH /api/admin/guests/[id] enforces quotaUsed floor (400) and updates waStatus (200)", async () => {
    mockAdminCookie = signAdminSessionToken();
    const existingRow = {
      id: SAMPLE_UUID,
      display_name: "Budi",
      phone_normalized: "6281234567890",
      group_label: null,
      invite_token: "tok1234567",
      quota_limit: 5,
      quota_used: 3,
      rsvp_status: "hadir",
      attending_count: 2,
      wa_status: "pending",
      wa_sent_at: null,
    };

    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: existingRow, error: null }),
        }),
      }),
      update: () => ({
        eq: () => ({
          select: () => ({
            single: async () => ({
              data: {
                ...existingRow,
                wa_status: "sent",
                wa_sent_at: "2026-12-16T00:00:00Z",
              },
              error: null,
            }),
          }),
        }),
      }),
    });

    const { PATCH } = await import("@/app/api/admin/guests/[id]/route");

    const badRes = await PATCH(
      new Request(`http://localhost/api/admin/guests/${SAMPLE_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({ quotaLimit: 2 }),
      }),
      { params: Promise.resolve({ id: SAMPLE_UUID }) }
    );
    expect(badRes.status).toBe(400);

    const okRes = await PATCH(
      new Request(`http://localhost/api/admin/guests/${SAMPLE_UUID}`, {
        method: "PATCH",
        body: JSON.stringify({ waStatus: "sent" }),
      }),
      { params: Promise.resolve({ id: SAMPLE_UUID }) }
    );
    expect(okRes.status).toBe(200);
    expect((await okRes.json()).guest.waStatus).toBe("sent");
  });

  it("DELETE /api/admin/guests/[id] cleans Cloudinary photos and deletes guest", async () => {
    mockAdminCookie = signAdminSessionToken();
    mockFrom.mockImplementation((table: string) => {
      if (table === "guests") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { id: SAMPLE_UUID }, error: null }),
            }),
          }),
          delete: () => ({
            eq: async () => ({ error: null }),
          }),
        };
      }
      if (table === "dispocam_photos") {
        return {
          select: () => ({
            eq: async () => ({
              data: [
                {
                  id: "22222222-2222-4222-8222-222222222222",
                  cloudinary_public_id: "wealmosthere/dispocam/p1",
                },
              ],
              error: null,
            }),
          }),
        };
      }
      return {};
    });

    const { DELETE } = await import("@/app/api/admin/guests/[id]/route");
    const res = await DELETE(
      new Request(`http://localhost/api/admin/guests/${SAMPLE_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: SAMPLE_UUID }) }
    );

    expect(res.status).toBe(200);
    expect(mockDeleteCloudinary).toHaveBeenCalledWith("wealmosthere/dispocam/p1");
    expect((await res.json()).removedPhotoIds).toEqual([
      "22222222-2222-4222-8222-222222222222",
    ]);
  });

  it("POST /api/admin/guests/import upserts existing phones and reports row errors", async () => {
    mockAdminCookie = signAdminSessionToken();
    mockFrom.mockReturnValue({
      select: async () => ({
        data: [
          {
            id: SAMPLE_UUID,
            phone_normalized: "6281234567890",
            invite_token: "keep123456",
            quota_used: 4,
          },
        ],
        error: null,
      }),
      update: () => ({
        eq: async () => ({ error: null }),
      }),
      insert: async () => ({ error: null }),
    });

    const { POST } = await import("@/app/api/admin/guests/import/route");
    const csvText = [
      "nama,no_hp,grup,kuota",
      "Budi Update,081234567890,Kampus,2",
      "Tamu Baru,085711112222,Kantor,6",
      "Tamu Rusak,123,Kantor,5",
    ].join("\n");

    const res = await POST(
      new Request("http://localhost/api/admin/guests/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText, defaultQuota: 5 }),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({
      totalRows: 3,
      created: 1,
      updated: 1,
      failed: 1,
      errors: [{ row: 3, reason: "Nomor HP minimal 6 karakter" }],
    });
  });

  it("GET /api/admin/guests/export returns UTF-8 BOM CSV", async () => {
    mockAdminCookie = signAdminSessionToken();
    mockFrom.mockReturnValue({
      select: () => ({
        order: async () => ({
          data: [
            {
              id: SAMPLE_UUID,
              display_name: "Budi Santoso",
              phone_normalized: "6281234567890",
              group_label: "VIP",
              invite_token: "tok1234567",
              quota_limit: 5,
              quota_used: 1,
              rsvp_status: "hadir",
              attending_count: 2,
              wa_status: "sent",
              wa_sent_at: null,
            },
          ],
          error: null,
        }),
      }),
    });

    const { GET } = await import("@/app/api/admin/guests/export/route");
    const res = await GET(new Request("http://localhost/api/admin/guests/export"));

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    const body = await res.text();
    expect(body).toContain("Nama,No HP,Grup,Link Undangan,RSVP");
    expect(body).toContain("https://wealmosthere.vercel.app/i/tok1234567");
  });

  it("DELETE /api/admin/photos/[id] removes Cloudinary asset and DB row", async () => {
    mockAdminCookie = signAdminSessionToken();
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: {
              id: SAMPLE_UUID,
              cloudinary_public_id: "wealmosthere/dispocam/photo-1",
            },
            error: null,
          }),
        }),
      }),
      delete: () => ({
        eq: async () => ({ error: null }),
      }),
    });

    const { DELETE } = await import("@/app/api/admin/photos/[id]/route");
    const res = await DELETE(
      new Request(`http://localhost/api/admin/photos/${SAMPLE_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: SAMPLE_UUID }) }
    );

    expect(res.status).toBe(200);
    expect(mockDeleteCloudinary).toHaveBeenCalledWith(
      "wealmosthere/dispocam/photo-1"
    );
    expect((await res.json()).deletedId).toBe(SAMPLE_UUID);
  });

  it("DELETE /api/admin/wishes/[id] removes wish row", async () => {
    mockAdminCookie = signAdminSessionToken();
    mockFrom.mockReturnValue({
      delete: () => ({
        eq: () => ({
          select: () => ({
            maybeSingle: async () => ({ data: { id: SAMPLE_UUID }, error: null }),
          }),
        }),
      }),
    });

    const { DELETE } = await import("@/app/api/admin/wishes/[id]/route");
    const res = await DELETE(
      new Request(`http://localhost/api/admin/wishes/${SAMPLE_UUID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: SAMPLE_UUID }) }
    );

    expect(res.status).toBe(200);
    expect((await res.json()).deletedId).toBe(SAMPLE_UUID);
  });
});
