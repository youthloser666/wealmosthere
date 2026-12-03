import { getSupabaseServerClient } from "../src/lib/supabase/server";
import { FonnteGateway } from "./whatsapp/fonnte";
import { buildInvitationMessage } from "./whatsapp/gateway";

interface BlastArgs {
  batchSize: number;
  delayMs: number;
  retryFailed: boolean;
  onlyToken: string | null;
  dryRun: boolean;
}

function parseArgs(argv: string[]): BlastArgs {
  let batchSize = 20;
  let delayMs = 4000;
  let retryFailed = false;
  let onlyToken: string | null = null;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--batch-size" && argv[i + 1]) {
      batchSize = Math.max(1, Number(argv[++i]) || 20);
    } else if (arg === "--delay-ms" && argv[i + 1]) {
      delayMs = Math.max(250, Number(argv[++i]) || 4000);
    } else if (arg === "--retry-failed") {
      retryFailed = true;
    } else if (arg === "--only-token" && argv[i + 1]) {
      onlyToken = argv[++i].trim().toLowerCase();
    } else if (arg === "--dry-run") {
      dryRun = true;
    }
  }

  return { batchSize, delayMs, retryFailed, onlyToken, dryRun };
}

function sleepWithJitter(baseMs: number): Promise<void> {
  const jitter = 0.8 + Math.random() * 0.4; // +/- 20%
  const ms = Math.round(baseMs * jitter);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const baseUrl = (
    process.env.PUBLIC_INVITE_BASE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");

  const supabase = getSupabaseServerClient();
  const allowedStatuses = args.retryFailed ? ["pending", "failed"] : ["pending"];

  let query = supabase
    .from("guests")
    .select("id, display_name, phone_normalized, invite_token, wa_status")
    .in("wa_status", allowedStatuses)
    .order("created_at", { ascending: true })
    .limit(args.batchSize);

  if (args.onlyToken) {
    query = query.eq("invite_token", args.onlyToken);
  }

  const { data: targets, error } = await query;
  if (error) {
    throw new Error(`Failed loading blast queue: ${error.message}`);
  }

  const queue = targets ?? [];
  if (queue.length === 0) {
    console.log("No pending guests in WhatsApp blast queue.");
    return;
  }

  const fonnteToken = process.env.FONNTE_TOKEN ?? "";
  if (!args.dryRun && !fonnteToken) {
    throw new Error("Missing FONNTE_TOKEN environment variable.");
  }

  const gateway = new FonnteGateway({
    token: fonnteToken,
    useButtons: process.env.FONNTE_USE_BUTTONS === "true",
  });

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < queue.length; i++) {
    const guest = queue[i];
    const invitationUrl = `${baseUrl}/i/${guest.invite_token}`;
    const messageText = buildInvitationMessage(guest.display_name, invitationUrl);

    if (args.dryRun) {
      console.log(`[DRY-RUN] -> ${guest.display_name} (${guest.phone_normalized}) | ${invitationUrl}`);
      continue;
    }

    const result = await gateway.sendInvitation({
      targetPhone: guest.phone_normalized,
      guestName: guest.display_name,
      invitationUrl,
      messageText,
    });

    await supabase.from("dispatch_logs").insert({
      guest_id: guest.id,
      provider: result.provider,
      status: result.success ? "sent" : "failed",
      external_message_id: result.externalMessageId ?? null,
      error_message: result.errorMessage ?? null,
    });

    if (result.success) {
      await supabase
        .from("guests")
        .update({
          wa_status: "sent",
          wa_sent_at: new Date().toISOString(),
        })
        .eq("id", guest.id);
      sent++;
      console.log(`[SENT] ${guest.display_name} (${guest.phone_normalized})`);
    } else {
      await supabase
        .from("guests")
        .update({ wa_status: "failed" })
        .eq("id", guest.id);
      failed++;
      console.error(
        `[FAILED] ${guest.display_name} (${guest.phone_normalized}): ${result.errorMessage}`
      );
    }

    if (i < queue.length - 1) {
      await sleepWithJitter(args.delayMs);
    }
  }

  console.log(
    JSON.stringify({
      processed: queue.length,
      sent,
      failed,
      dryRun: args.dryRun,
    })
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
