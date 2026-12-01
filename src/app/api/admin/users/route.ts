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
  if (authError || !userData.user) return NextResponse.json({ error: "Authentication is required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const userId = typeof body?.userId === "string" ? body.userId : "";
  if (!/^[0-9a-f-]{36}$/i.test(userId) || typeof body?.suspended !== "boolean") {
    return NextResponse.json({ error: "Invalid account action." }, { status: 400 });
  }
  const { error } = await supabase.rpc("admin_set_profile_suspended", {
    p_user_id: userId,
    p_is_suspended: body.suspended,
  });
  if (error) {
    const forbidden = error.message.toLowerCase().includes("only administrators");
    return NextResponse.json({ error: forbidden ? "Administrator access is required." : "Account could not be updated." }, {
      status: forbidden ? 403 : 400,
    });
  }
  return NextResponse.json({ updated: true });
}
