import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";

export const VISITOR_COOKIE = "marketly_visitor";
export const SESSION_COOKIE = "marketly_session";

export function isUuid(value: string | undefined): value is string {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
  );
}

export async function getOrCreateAnonymousIdentifiers() {
  const cookieStore = await cookies();
  let visitorId = cookieStore.get(VISITOR_COOKIE)?.value;
  let sessionId = cookieStore.get(SESSION_COOKIE)?.value;

  if (!isUuid(visitorId)) visitorId = randomUUID();
  if (!sessionId || !/^marketly-[A-Za-z0-9-]{16,127}$/.test(sessionId)) {
    sessionId = `marketly-${randomUUID()}`;
  }

  return { visitorId, sessionId };
}

export function visitorCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
