import type { WhatsAppGateway, WhatsAppSendPayload, WhatsAppSendResult } from "./gateway";

export interface FonnteOptions {
  token: string;
  useButtons?: boolean;
  endpoint?: string;
  fetcher?: typeof fetch;
}

export class FonnteGateway implements WhatsAppGateway {
  private readonly token: string;
  private readonly useButtons: boolean;
  private readonly endpoint: string;
  private readonly fetcher: typeof fetch;

  constructor(options: FonnteOptions) {
    this.token = options.token;
    this.useButtons = options.useButtons ?? false;
    this.endpoint = options.endpoint ?? "https://api.fonnte.com/send";
    this.fetcher = options.fetcher ?? fetch;
  }

  buildRequestBody(payload: WhatsAppSendPayload): Record<string, string> {
    const body: Record<string, string> = {
      target: payload.targetPhone,
      message: payload.messageText,
      url: payload.invitationUrl,
      countryCode: "62",
    };

    if (this.useButtons) {
      body.buttonJSON = JSON.stringify({
        message: payload.messageText,
        footer: "Undangan Pernikahan Nisa & Reyfaldi",
        buttons: [
          {
            id: "open_invitation",
            message: "Buka Undangan",
            url: payload.invitationUrl,
          },
        ],
      });
    }

    return body;
  }

  async sendInvitation(
    payload: WhatsAppSendPayload
  ): Promise<WhatsAppSendResult> {
    try {
      const form = new URLSearchParams(this.buildRequestBody(payload));
      const response = await this.fetcher(this.endpoint, {
        method: "POST",
        headers: {
          Authorization: this.token,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });

      const data = (await response.json()) as {
        status?: boolean;
        id?: string[];
        reason?: string;
        detail?: string;
      };

      if (!response.ok || !data.status) {
        return {
          provider: "fonnte",
          success: false,
          errorMessage:
            data.reason ?? data.detail ?? `HTTP ${response.status}`,
        };
      }

      return {
        provider: "fonnte",
        success: true,
        externalMessageId: data.id?.[0],
      };
    } catch (error) {
      return {
        provider: "fonnte",
        success: false,
        errorMessage:
          error instanceof Error ? error.message : "Unknown Fonnte error",
      };
    }
  }
}
