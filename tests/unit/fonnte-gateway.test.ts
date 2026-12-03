import { describe, expect, it, vi } from "vitest";
import { FonnteGateway } from "../../scripts/whatsapp/fonnte";
import { buildInvitationMessage } from "../../scripts/whatsapp/gateway";

describe("FonnteGateway", () => {
  it("builds personalized invitation message and Fonnte payload", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: true, id: ["msg-101"] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const gateway = new FonnteGateway({
      token: "test-fonnte-token",
      useButtons: true,
      fetcher: mockFetch as unknown as typeof fetch,
    });

    const url = "https://wealmosthere.vercel.app/i/abc1234567";
    const text = buildInvitationMessage("Budi Santoso", url);
    const result = await gateway.sendInvitation({
      targetPhone: "6281234567890",
      guestName: "Budi Santoso",
      invitationUrl: url,
      messageText: text,
    });

    expect(result).toEqual({
      provider: "fonnte",
      success: true,
      externalMessageId: "msg-101",
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [endpoint, init] = mockFetch.mock.calls[0];
    expect(endpoint).toBe("https://api.fonnte.com/send");
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      "test-fonnte-token"
    );
    expect(String(init?.body)).toContain("target=6281234567890");
    expect(String(init?.body)).toContain("buttonJSON=");
  });

  it("returns structured failure when Fonnte responds with status=false", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ status: false, reason: "device disconnected" }),
        { status: 200 }
      )
    );

    const gateway = new FonnteGateway({
      token: "bad-token",
      fetcher: mockFetch as unknown as typeof fetch,
    });

    const result = await gateway.sendInvitation({
      targetPhone: "6281234567890",
      guestName: "Budi",
      invitationUrl: "https://example.com/i/abc1234567",
      messageText: "Halo",
    });

    expect(result.success).toBe(false);
    expect(result.errorMessage).toBe("device disconnected");
  });
});
