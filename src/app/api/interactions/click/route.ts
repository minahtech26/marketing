import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getOrCreateAnonymousIdentifiers,
  SESSION_COOKIE,
  VISITOR_COOKIE,
  visitorCookieOptions,
} from "@/lib/anonymous-visitor";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const advertisementId =
    typeof body?.advertisementId === "string" ? body.advertisementId : null;
  const eventType =
    typeof body?.eventType === "string" ? body.eventType : null;
  if (
    !advertisementId ||
    !/^[0-9a-f-]{36}$/i.test(advertisementId) ||
    !eventType ||
    !["website", "whatsapp", "share", "other"].includes(eventType)
  ) {
    return NextResponse.json({ error: "Invalid interaction." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Interactions are not configured." }, { status: 503 });
  }

  const { visitorId, sessionId } = await getOrCreateAnonymousIdentifiers();
  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await supabase.rpc("record_advertisement_click", {
    p_advertisement_id: advertisementId,
    p_anonymous_visitor_id: visitorId,
    p_event_type: eventType,
  });
  if (error) {
    const status = error.message.toLowerCase().includes("too many") ? 429 : 400;
    return NextResponse.json({ error: "Click could not be recorded." }, { status });
  }

  const response = NextResponse.json({
    eventCount: Number(data) || 0,
  });
  response.cookies.set(VISITOR_COOKIE, visitorId, {
    ...visitorCookieOptions(),
    maxAge: 60 * 60 * 24 * 365,
  });
  response.cookies.set(SESSION_COOKIE, sessionId, {
    ...visitorCookieOptions(),
    maxAge: 60 * 60 * 24,
  });
  return response;
}
