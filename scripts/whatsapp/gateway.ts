export interface WhatsAppSendPayload {
  targetPhone: string;
  guestName: string;
  invitationUrl: string;
  messageText: string;
}

export interface WhatsAppSendResult {
  provider: "fonnte" | "meta_cloud";
  success: boolean;
  externalMessageId?: string;
  errorMessage?: string;
}

export interface WhatsAppGateway {
  sendInvitation(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult>;
}

export function buildInvitationMessage(
  guestName: string,
  invitationUrl: string
): string {
  return [
    `Assalamu'alaikum Wr. Wb.`,
    `Yth. *${guestName}*,`,
    ``,
    `Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri pernikahan kami:`,
    `*Nisa Lutfita Sari & M. Reyfaldi Virgiawan*`,
    ``,
    `Minggu, 17 Januari 2027`,
    `Akad Nikah: 08.00 WIB | Resepsi: 09.00 WIB`,
    `Joglo Nokerto, Wonokerto, Tegalrejo, Magelang`,
    ``,
    `Buka undangan digital pribadi Anda di sini:`,
    invitationUrl,
    ``,
    `Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.`,
    `Wassalamu'alaikum Wr. Wb.`,
  ].join("\n");
}
