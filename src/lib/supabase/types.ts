export type RsvpStatus = "pending" | "hadir" | "tidak_hadir";
export type WaStatus = "pending" | "sent" | "failed";

export interface GuestProfile {
  id: string;
  displayName: string;
  quotaLimit: number;
  quotaUsed: number;
  rsvpStatus: RsvpStatus;
  attendingCount: number;
}

export interface WallPhoto {
  id: string;
  uploaderName: string;
  secureUrl: string;
  caption: string | null;
  createdAt: string;
  isVisible?: boolean;
}

export interface WishEntry {
  id: string;
  authorName: string;
  message: string;
  rsvpStatus: "hadir" | "tidak_hadir";
  attendingCount: number;
  createdAt: string;
}

export interface GuestRow {
  id: string;
  display_name: string;
  phone_normalized: string;
  invite_token: string;
  group_label: string | null;
  quota_limit: number;
  quota_used: number;
  rsvp_status: RsvpStatus;
  attending_count: number;
  wa_status: WaStatus;
  wa_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DispocamPhotoRow {
  id: string;
  guest_id: string;
  uploader_name: string;
  cloudinary_public_id: string;
  secure_url: string;
  bytes: number;
  caption: string | null;
  is_visible: boolean;
  created_at: string;
}

export interface GuestWishRow {
  id: string;
  guest_id: string;
  author_name: string;
  message: string;
  rsvp_status: "hadir" | "tidak_hadir";
  attending_count: number;
  created_at: string;
}

export interface AdminSummary {
  totalGuests: number;
  waSentCount: number;
  rsvpHadirCount: number;
  totalAttendingHeadcount: number;
  totalWishes: number;
  totalPhotos: number;
  hiddenPhotos: number;
}

export interface AdminGuest {
  id: string;
  displayName: string;
  phoneNormalized: string;
  groupLabel: string | null;
  inviteToken: string;
  quotaLimit: number;
  quotaUsed: number;
  rsvpStatus: RsvpStatus;
  attendingCount: number;
  waStatus: WaStatus;
  waSentAt: string | null;
}

export interface AdminPhoto {
  id: string;
  uploaderName: string;
  secureUrl: string;
  caption: string | null;
  isVisible: boolean;
  bytes: number;
  createdAt: string;
}

export interface AdminWish {
  id: string;
  guestId: string;
  authorName: string;
  message: string;
  rsvpStatus: "hadir" | "tidak_hadir";
  attendingCount: number;
  createdAt: string;
}

export interface CsvImportResult {
  totalRows: number;
  created: number;
  updated: number;
  failed: number;
  errors: Array<{ row: number; reason: string }>;
}
