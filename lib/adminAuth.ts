import { createHmac, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE = "jv_admin";

/** Server-only password. Falls back to the old public variable during migration. */
export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "";
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function checkAdminPassword(input: string): boolean {
  const password = getAdminPassword();
  if (!password) return false;
  return safeEqual(input, password);
}

export function createAdminToken(): string {
  const password = getAdminPassword();
  if (!password) return "";
  return createHmac("sha256", password).update("jody-verse-admin-v1").digest("hex");
}

export function isAdminAuthed(req: Request): boolean {
  const expected = createAdminToken();
  if (!expected) return false;
  const header = req.headers.get("cookie") || "";
  const part = header
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${ADMIN_COOKIE}=`));
  if (!part) return false;
  const value = decodeURIComponent(part.slice(ADMIN_COOKIE.length + 1));
  return safeEqual(value, expected);
}
