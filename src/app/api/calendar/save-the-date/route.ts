import { NextResponse } from "next/server";
import {
  buildWeddingCalendarIcs,
  WEDDING_CALENDAR_FILENAME,
} from "@/lib/save-the-date";

export async function GET() {
  return new NextResponse(buildWeddingCalendarIcs(), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${WEDDING_CALENDAR_FILENAME}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
