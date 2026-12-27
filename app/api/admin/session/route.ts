import { NextResponse } from "next/server";
import { isAdminAuthed } from "../../../../lib/adminAuth";

/** GET /api/admin/session — tells the admin page if the cookie is still valid. */
export async function GET(req: Request) {
  return NextResponse.json({ authenticated: isAdminAuthed(req) });
}
