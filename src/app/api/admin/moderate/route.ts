import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Administration is not configured." }, { status: 503 });
  }

  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const advertisementId = typeof body?.advertisementId === "string" ? body.advertisementId : "";
  const status = typeof body?.status === "string" ? body.status : "";
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 2000) : null;
  if (!/^[0-9a-f-]{36}$/i.test(advertisementId)) {
    return NextResponse.json({ error: "Invalid advertisement." }, { status: 400 });
  }
  if (!["approved", "rejected", "suspended"].includes(status)) {
    return NextResponse.json({ error: "Invalid moderation status." }, { status: 400 });
  }

  const { error } = await supabase.rpc("admin_moderate_advertisement", {
    p_advertisement_id: advertisementId,
    p_next_status: status,
    p_reason: reason,
  });
  if (error) {
    const forbidden = error.message.toLowerCase().includes("only administrators");
    return NextResponse.json({ error: forbidden ? "Administrator access is required." : "Advertisement could not be moderated." }, {
      status: forbidden ? 403 : 400,
    });
  }

  return NextResponse.json({ moderated: true, status });
}
