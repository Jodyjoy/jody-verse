import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, checkAdminPassword, createAdminToken, getAdminPassword } from "../../../../lib/adminAuth";

/** POST /api/admin/login — check the password on the server and set an httpOnly cookie. */
export async function POST(req: NextRequest) {
  try {
    if (!getAdminPassword()) {
      return NextResponse.json(
        { error: "No admin password is set on the server. Add ADMIN_PASSWORD to .env.local." },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => null);
    const password = typeof body?.password === "string" ? body.password : "";

    if (!checkAdminPassword(password)) {
      return NextResponse.json({ error: "Wrong password. Access denied." }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE, createAdminToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
}

/** DELETE /api/admin/login — sign out. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
